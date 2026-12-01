# FotoLP Creative Studio 3.0

## Update (existing FotoLP only)
Stop Next.js. Run the downloaded `Update-FotoLP-V3.ps1` with `-DryRun`, then without it. The script backs up overwritten files and creates `Restore-FotoLP.ps1` under `D:\freetime\.FotoLP-backups`. It does not run SQL, npm, change env files or delete images. If a guard fails, no files are written. The patch assumes the latest Studio, Photo Wall, Home Lightbox and Clean Detail updates.

1. Supabase SQL Editor: run `supabase/06-studio-v3.sql` after previous migrations 02, 04 and 05. It makes category nullable and adds public profile settings with admin-only write RLS. It preserves existing projects, images, categories, bookings, Intro and Auth accounts. It does not change Storage settings. Verify `fotolp-images` and project global upload limit both allow at least 10 MiB.
2. Run `npm.cmd install` from the project. This installs `tus-js-client` (4.x), and updates the lockfile. Then `npm.cmd run typecheck`, `npm.cmd run build`, `npm.cmd run dev`.
3. Test `/`, `/work`, `/contact`, `/admin`, a project detail, mobile navigation, create draft without category, upload a 7–10 MiB image, publish, reorder without filters, rename/delete category and save settings. Refresh public pages after saving.

## Public
Home = all images with existing Masonry and single-image Lightbox. Projects = cover grid, optional filters for nonempty categories (no Project dropdown). Contact = configurable name, location, email, Instagram, Behance and note. Navigation uses text logo and a simple desktop bar; mobile uses a compact menu. Detail uses the unchanged horizontal Lenis/GSAP and original-image Lightbox. Intro remains at `/intro` but is no longer linked from public navigation.

## Admin
Projects: visual grid/list, search, category/publication filters. Disable filters to reorder all projects; drag handles and keyboard arrow buttons use existing database RPC. New projects start at the front. Project editor saves a draft or publishes; category is optional. Existing category deletion can transfer projects or leave them uncategorized; it does not delete projects. Media: photos attached to saved projects, including draft projects, with a link to edit the associated project (not a raw Storage file manager). Appearance: text brand and desktop gallery density. Contact: public profile links and contact details. Settings: change password. Legacy Intro settings are retained under Appearance. Thumbnails use Next.js image optimization for local and configured Supabase public images; full-size Lightboxes use the original URLs. Other trusted image sources fall back to original URLs.

Project image upload: JPG/PNG/WebP/AVIF, max 10 MiB, up to 3 uploads at once, TUS retry and per-image progress. Retry is within an active upload, not across browser reload. Existing Intro upload unchanged. Source and database do not delete Storage objects when removing a photo from a project. Storage is public; do not upload confidential work. Image optimization uses server resources/cache; benchmark on the actual hosting environment.

## Rollback
The generated restore script only restores source. It does not undo SQL migration or npm lockfile changes. Since 06 is additive except for making category nullable and extending category deletion, avoid restoring an older admin if uncategorized projects have been created; assign a category first. Keep the migration and database backup. Restore source and run npm.cmd install if necessary. No live production build or Windows/SQL integration test was possible in the preparation environment.
