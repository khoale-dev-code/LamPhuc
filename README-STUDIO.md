# FotoLP Studio upgrade

1. Stop Next.js. Run Update-FotoLP-Studio.ps1 -DryRun, then run without -DryRun.
2. In Supabase SQL Editor, run supabase/04-studio-ordering.sql once, after the existing 02-portfolio-cms.sql. This installs two invoker RPCs; it does not change existing rows. Do not rerun the old schema.
3. Restart npm.cmd run dev and open /admin. Use the existing authorized account.

- Categories: Edit name (slug stays the same), delete empty category, or transfer its projects to another category and delete atomically. Create a replacement category first if there is no destination. Files and projects are preserved.
- Grip ⠿: hold and drag a row to its desired position, then release. Or use arrows / keyboard arrows on the grip. Project/category order is saved with one RPC. Gallery photo order is saved with the project. The cover remains first in the public detail.
- Upload uses original bytes, batches up to three files, 6 MiB each. Unreferenced uploaded files are not removed automatically. Public bucket images are not private, including draft images.
- Initial project query excludes gallery JSON and description; editor loads details only on demand. Images use native lazy loading. No dependency changes.
- Existing public pages and database policies are unchanged. Refresh public pages after saving. No local fallback demo rows are imported automatically.
- Source rollback script is in D:\freetime\.FotoLP-backups. It restores source only, not database data. SQL migration can be run again safely.
