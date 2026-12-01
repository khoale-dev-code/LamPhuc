-- Run AFTER schema.sql. Repeatable, preserves projects and bookings.
begin;
create table if not exists public.portfolio_categories (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 70),
  name text not null unique check (char_length(btrim(name)) between 1 and 40),
  sort_order integer not null default 0
);
create unique index if not exists portfolio_category_name_ci on public.portfolio_categories (lower(name));
insert into public.portfolio_categories(slug,name,sort_order)
select seed.* from (values ('fashion','Fashion',10),('portrait','Portrait',20),('editorial','Editorial',30),('lifestyle','Lifestyle',40),('lookbook','Lookbook',50),('catalog','Catalog',60)) as seed(slug,name,sort_order)
where not exists (select 1 from public.portfolio_categories) on conflict do nothing;
-- The original starter constrained category to four names. Replace with a foreign key.
alter table public.projects drop constraint if exists projects_category_check;
insert into public.portfolio_categories(slug,name,sort_order)
select 'legacy-' || md5(category), category, 100 from (select distinct category from public.projects) as existing
where not exists (select 1 from public.portfolio_categories c where c.name=existing.category)
on conflict do nothing;
do $$ begin
 if not exists (select 1 from pg_constraint where conname='fotolp_projects_category_fk' and conrelid='public.projects'::regclass) then
   alter table public.projects add constraint fotolp_projects_category_fk foreign key(category) references public.portfolio_categories(name) on update cascade on delete restrict;
 end if;
end $$;
create table if not exists public.portfolio_admins (
 user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.portfolio_admins enable row level security;
revoke all on public.portfolio_admins from public, anon, authenticated;
grant select on public.portfolio_admins to authenticated;
drop policy if exists fotolp_admin_self on public.portfolio_admins;
create policy fotolp_admin_self on public.portfolio_admins for select to authenticated using (user_id=(select auth.uid()));
alter table public.portfolio_categories enable row level security;
revoke all on public.portfolio_categories from public, anon, authenticated;
grant select on public.portfolio_categories to anon, authenticated;
grant insert, update, delete on public.portfolio_categories to authenticated;
drop policy if exists fotolp_categories_read on public.portfolio_categories;
create policy fotolp_categories_read on public.portfolio_categories for select to anon, authenticated using (true);
drop policy if exists fotolp_categories_admin on public.portfolio_categories;
create policy fotolp_categories_admin on public.portfolio_categories for all to authenticated
 using (exists (select 1 from public.portfolio_admins a where a.user_id=(select auth.uid())))
 with check (exists (select 1 from public.portfolio_admins a where a.user_id=(select auth.uid())));
alter table public.projects enable row level security;
grant select, insert, update, delete on public.projects to authenticated;
-- Existing published-only visitor policy remains in effect. Admins can read drafts too.
drop policy if exists fotolp_projects_admin on public.projects;
create policy fotolp_projects_admin on public.projects for all to authenticated
 using (exists (select 1 from public.portfolio_admins a where a.user_id=(select auth.uid())))
 with check (exists (select 1 from public.portfolio_admins a where a.user_id=(select auth.uid())));
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('fotolp-images','fotolp-images',true,6291456,array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do nothing;
drop policy if exists fotolp_cms_upload on storage.objects;
create policy fotolp_cms_upload on storage.objects for insert to authenticated
 with check (bucket_id='fotolp-images' and (storage.foldername(name))[1]='cms'
 and exists (select 1 from public.portfolio_admins a where a.user_id=(select auth.uid())));
commit;
-- AFTER creating an account in Authentication > Users, run separately:
-- insert into public.portfolio_admins(user_id) values ('USER_UUID_HERE') on conflict do nothing;
