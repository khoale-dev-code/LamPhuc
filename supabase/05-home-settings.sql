-- Run after 02-portfolio-cms.sql. Repeatable, preserves saved homepage settings.
begin;
create table if not exists public.portfolio_home (
  id integer primary key check (id=1),
  title text not null default 'FUCCCNGUYN' check (char_length(btrim(title)) between 1 and 40),
  image_path text check (image_path is null or image_path ~ '^cms/home/[0-9a-f-]{36}\.(jpg|png|webp|avif)$'),
  grayscale boolean not null default true,
  brightness integer not null default 62 check (brightness between 20 and 100),
  position_x integer not null default 50 check (position_x between 0 and 100),
  position_y integer not null default 36 check (position_y between 0 and 100)
);
insert into public.portfolio_home(id) values (1) on conflict (id) do nothing;
alter table public.portfolio_home enable row level security;
revoke all on public.portfolio_home from public, anon, authenticated;
grant select on public.portfolio_home to anon, authenticated;
grant update(title,image_path,grayscale,brightness,position_x,position_y) on public.portfolio_home to authenticated;
drop policy if exists fotolp_home_read on public.portfolio_home;
create policy fotolp_home_read on public.portfolio_home for select to anon, authenticated using (id=1);
drop policy if exists fotolp_home_admin_update on public.portfolio_home;
create policy fotolp_home_admin_update on public.portfolio_home for update to authenticated
using (id=1 and exists(select 1 from public.portfolio_admins a where a.user_id=(select auth.uid())))
with check (id=1 and exists(select 1 from public.portfolio_admins a where a.user_id=(select auth.uid())));
commit;
-- Uses existing fotolp-images bucket and cms/ upload policy. Keep bucket limit >= 10 MB.
