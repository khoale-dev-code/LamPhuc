[CmdletBinding()]
param(
    [Parameter(Mandatory=$true)][string]$ZipName,
    [Parameter(Mandatory=$true)][string]$ProjectName,
    [string]$DownloadDir = (Join-Path $env:USERPROFILE 'Downloads'),
    [string]$DestinationRoot = 'D:\freetime',
    [switch]$DryRun
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
function Assert-SafeName([string]$Name) {
    if ($Name -notmatch '^[a-zA-Z0-9][a-zA-Z0-9._-]*$' -or $Name.EndsWith('.') -or $Name -match '^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)') { throw "Unsafe name: $Name" }
}
Assert-SafeName $ZipName
Assert-SafeName $ProjectName
if (-not $ZipName.EndsWith('.zip',[StringComparison]::OrdinalIgnoreCase)) { throw 'ZipName must end in .zip.' }
$zipPath = Join-Path $DownloadDir $ZipName
$root = [IO.Path]::GetFullPath($DestinationRoot)
$target = Join-Path $root $ProjectName
if (-not (Test-Path -LiteralPath $zipPath -PathType Leaf)) { throw "ZIP not found: $zipPath" }
if (-not (Test-Path -LiteralPath $root -PathType Container)) { throw "Destination root must already exist: $root" }
if (Test-Path -LiteralPath $target) { throw "Destination already exists: $target" }
# Reject junctions/reparse points in the destination root and its parents.
$parent = Get-Item -LiteralPath $root -Force
while ($null -ne $parent) {
    if (($parent.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0) { throw "Reparse point not allowed: $($parent.FullName)" }
    $parent = $parent.Parent
}
$archive = [IO.Compression.ZipFile]::OpenRead($zipPath)
$temp = $null
try {
    $seen = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
    $files = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
    $total = [long]0
    if ($archive.Entries.Count -gt 10000) { throw 'Too many ZIP entries.' }
    foreach ($entry in $archive.Entries) {
        $name = $entry.FullName.Replace('\','/')
        if ($name.StartsWith('/') -or $name.Contains('//') -or $name.Contains(':')) { throw "Unsafe ZIP path: $name" }
        $relative = $name.TrimEnd('/')
        if ([string]::IsNullOrWhiteSpace($relative)) { throw 'Empty ZIP path.' }
        foreach ($part in $relative.Split('/')) {
            if ($part -eq '.' -or $part -eq '..' -or $part.EndsWith('.') -or $part.EndsWith(' ') -or $part -match '[<>:"|?*\x00-\x1f]' -or $part -match '^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)') { throw "Unsafe ZIP segment: $part" }
        }
        $mode = ($entry.ExternalAttributes -shr 16) -band 0xF000
        if ($mode -eq 0xA000 -or ($entry.ExternalAttributes -band 0x400) -ne 0) { throw "Link or reparse entry rejected: $name" }
        if (-not $seen.Add($relative)) { throw "Duplicate ZIP path: $name" }
        if (-not $name.EndsWith('/')) { [void]$files.Add($relative) }
        $total += $entry.Length
        if ($total -gt 1GB) { throw 'Uncompressed ZIP exceeds 1 GB.' }
    }
    foreach ($name in $seen) {
        $parts = $name.Split('/')
        for ($i=1; $i -lt $parts.Length; $i++) {
            $prefix = ($parts[0..($i-1)] -join '/')
            if ($files.Contains($prefix)) { throw "File/directory conflict: $name" }
        }
    }
    foreach ($required in @('package.json','app/page.tsx','README.md')) { if (-not $files.Contains($required)) { throw "Missing required root file: $required" } }
    Write-Host "ZIP: $zipPath"
    Write-Host "Destination: $target"
    Write-Host "Validated $($archive.Entries.Count) entries; uncompressed bytes: $total"
    if ($DryRun) { Write-Host 'DRY RUN: no files or folders changed.' -ForegroundColor Green; return }
    $temp = Join-Path $root ('.fotolp-extract-' + [Guid]::NewGuid().ToString('N'))
    [void][IO.Directory]::CreateDirectory($temp)
    $boundary = [IO.Path]::GetFullPath($temp).TrimEnd('\') + '\'
    foreach ($entry in $archive.Entries) {
        $name = $entry.FullName.Replace('\','/')
        $out = [IO.Path]::GetFullPath((Join-Path $temp $name))
        if (-not $out.StartsWith($boundary,[StringComparison]::OrdinalIgnoreCase)) { throw "Path escapes temp directory: $name" }
        if ($name.EndsWith('/')) { [void][IO.Directory]::CreateDirectory($out); continue }
        [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($out))
        $inputStream = $entry.Open()
        try { $outputStream = [IO.File]::Open($out,[IO.FileMode]::CreateNew); try { $inputStream.CopyTo($outputStream) } finally { $outputStream.Dispose() } } finally { $inputStream.Dispose() }
    }
    if (Test-Path -LiteralPath $target) { throw "Destination appeared during extraction: $target" }
    [IO.Directory]::Move($temp,$target)
    $temp = $null
    Write-Host "Extracted: $target" -ForegroundColor Green
} finally {
    $archive.Dispose()
    if ($null -ne $temp -and (Test-Path -LiteralPath $temp)) { Remove-Item -LiteralPath $temp -Recurse -Force }
}
