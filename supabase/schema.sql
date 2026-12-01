-- Run once in the Supabase SQL editor. No public write permissions.
begin;
create table if not exists public.projects (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 1 and 150),
  category text not null check (category in ('Fashion','Portrait','Editorial','Lifestyle')),
  cover text not null,
  description text not null default '',
  images jsonb not null default '[]'::jsonb check (jsonb_typeof(images) = 'array'),
  sort_order integer not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) between 3 and 254),
  kind text not null check (kind in ('Fashion','Portrait','Editorial','Lifestyle','Other')),
  date date,
  message text not null check (char_length(message) between 10 and 2000),
  status text not null default 'new' check (status in ('new','contacted','closed')),
  created_at timestamptz not null default now()
);
alter table public.projects enable row level security;
alter table public.bookings enable row level security;
revoke all on public.projects, public.bookings from anon, authenticated;
grant select on public.projects to anon, authenticated;
grant select, insert, update, delete on public.projects, public.bookings to service_role;
drop policy if exists "published portfolio" on public.projects;
create policy "published portfolio" on public.projects for select to anon, authenticated using (published);
-- Bookings are written by the server's secret key; visitors cannot read or write directly.
insert into storage.buckets (id,name,public) values ('portfolio','portfolio',true) on conflict (id) do nothing;
commit;
