-- Apply after schema.sql and 02-portfolio-cms.sql. Existing bookings are preserved.
begin;
alter table public.bookings enable row level security;
alter table public.bookings drop constraint if exists bookings_status_check;
alter table public.bookings add constraint bookings_status_check
  check (status in ('new','read','contacted','confirmed','completed','closed'));
alter table public.bookings add column if not exists email_notification text not null default 'not_sent';
alter table public.bookings drop constraint if exists bookings_email_notification_check;
alter table public.bookings add constraint bookings_email_notification_check
  check (email_notification in ('not_sent','pending','accepted','failed','not_configured'));
create index if not exists fotolp_bookings_created_idx on public.bookings (created_at desc, id desc);
create index if not exists fotolp_bookings_status_idx on public.bookings (status, created_at desc, id desc);
-- No browser inserts/deletes, and only the status column can be updated by admins.
revoke all on public.bookings from public, anon, authenticated;
grant select, update(status) on public.bookings to authenticated;
grant select, insert, update on public.bookings to service_role;
drop policy if exists fotolp_booking_read on public.bookings;
drop policy if exists fotolp_booking_update on public.bookings;
drop policy if exists fotolp_booking_admin_guard on public.bookings;
create policy fotolp_booking_admin_guard on public.bookings as restrictive for all to authenticated
  using (exists (select 1 from public.portfolio_admins a where a.user_id=(select auth.uid())))
  with check (exists (select 1 from public.portfolio_admins a where a.user_id=(select auth.uid())));
create policy fotolp_booking_read on public.bookings for select to authenticated
  using (exists (select 1 from public.portfolio_admins a where a.user_id=(select auth.uid())));
create policy fotolp_booking_update on public.bookings for update to authenticated
  using (exists (select 1 from public.portfolio_admins a where a.user_id=(select auth.uid())))
  with check (exists (select 1 from public.portfolio_admins a where a.user_id=(select auth.uid())));
do $$ begin
  if not exists (select 1 from pg_publication where pubname='supabase_realtime') then
    raise exception 'Enable Supabase Realtime before running this migration';
  end if;
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='bookings') then
    alter publication supabase_realtime add table public.bookings;
  end if;
end $$;
commit;
