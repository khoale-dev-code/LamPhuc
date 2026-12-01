# FotoLP — Portfolio Studio

## Setup (Windows)
1. Stop Next.js. Run `Update-FotoLP-CMS.ps1 -DryRun`, then run it without `-DryRun`.
2. Open https://supabase.com/dashboard. Create or select the existing FotoLP project.
3. SQL Editor: for a new database only, run `supabase/schema.sql` from the original starter first. Then run `supabase/02-portfolio-cms.sql` in a new query. Do not rerun the original schema on an existing CMS database.
4. Authentication > Users > Add user > Create new user. Use the photographer's actual email and a strong unique password. Confirm the email if the account is created through the dashboard. Copy the user UUID from the Users list.
5. SQL Editor: run (replace UUID):

```sql
insert into public.portfolio_admins(user_id)
values ('USER_UUID_HERE') on conflict do nothing;
```

Only the SQL administrator can grant this permission. Disable public signup in Supabase Auth if the site is only for the photographer. No signup UI is provided.

6. Set `.env.local` at the root if not already configured:

```dotenv
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
# Existing booking backend only, optional; never expose to browser:
SUPABASE_SECRET_KEY=YOUR_SECRET_KEY
```

Do not put a secret or service_role key in SUPABASE_PUBLISHABLE_KEY. Never commit .env.local. The admin uses only the publishable key and the authenticated user's JWT. No additional npm dependency is required.

7. `npm.cmd run dev`, go to `http://localhost:3000/admin`, log in. Use the Danh mục and Dự án tabs. After saving, open or refresh the public site.

## Workflow
- Categories: create/rename/order/delete. Delete only empty categories. Category slug stays unchanged when renamed (links remain stable). Defaults Fashion, Portrait, Editorial, Lifestyle, Lookbook, Catalog. The public menu reads these rows ordered by sort_order and name. The Work page uses the slug as `?view=lookbook`.
- Projects: add title, category, description, sort_order, upload one or more images, choose cover, reorder, save draft or publish. The cover appears first in horizontal detail. A project keeps its slug after renaming.
- Upload: JPEG, PNG, WebP, AVIF, up to 6 MiB per file. Originals within this limit are uploaded without recompression. For large RAW/TIFF or JPEG, export a web-sized JPEG/WebP first. Use a secure origin (HTTPS or localhost).
- Project and image removal removes references from the portfolio, not the Storage files. This avoids accidentally breaking images used elsewhere. Review and clean unreferenced files manually in Supabase Storage. Unsuccessful or abandoned editing can leave uploaded files. Do not delete a file still referenced by a project.
- Published-only project RLS applies to public readers. The image bucket is intentionally public for web delivery: anyone with the direct URL can view an uploaded file, including one from a draft. Do not upload confidential/embargoed work. Draft does not mean private image storage. Booking data and API remain unchanged.
- No Supabase URL/key: public demo remains available and /admin shows setup help. Once configured, the public gallery uses only published database projects; sample photos are not imported automatically and cannot be edited in admin. Add your own projects before sending the public link. Empty database means an empty gallery.
- Admin is separate from the public menu. Auth + RLS protect writes, not the obscurity of /admin. Rotate passwords and revoke access by deleting the matching row from portfolio_admins when necessary.

## Verification after setup
- `npm.cmd run typecheck` and `npm.cmd run build`.
- Create Lookbook or Campaign; create a draft project with two photos. Open a private/incognito window: draft must not appear. Publish and refresh: category, cover and horizontal detail must work. Try editing with a different Auth user: access must be denied. Verify original booking still works if configured.
- Rollback script restores source files only. It does not undo SQL or uploaded data. Back up database before migration; preserve migration SQL and do not reset schema to undo a UI patch.
