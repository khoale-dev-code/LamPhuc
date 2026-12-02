-- FotoLP: run after 06-studio-v3.sql. No existing settings or bookings are removed.
begin;
alter table public.portfolio_site
  add column if not exists booking_form_enabled boolean not null default true,
  add column if not exists instagram_dm_enabled boolean not null default true,
  add column if not exists gmail_enabled boolean not null default true;
-- Existing SELECT/UPDATE grants and RLS from 06 continue to apply to these public settings.
commit;
