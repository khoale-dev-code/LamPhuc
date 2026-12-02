-- Apply after 07-booking-inbox.sql. Does not remove existing bookings.
begin;
create table if not exists public.booking_replies (
  id uuid primary key,
  booking_id uuid not null references public.bookings(id) on delete restrict,
  admin_id uuid not null,
  recipient text not null check (char_length(recipient) between 3 and 254),
  subject text not null check (char_length(subject) between 1 and 180),
  body text not null check (char_length(body) between 1 and 10000),
  state text not null default 'pending' check (state in ('pending','accepted','failed','unknown')),
  reason text,
  provider_id text,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create index if not exists fotolp_booking_replies_idx on public.booking_replies(booking_id,created_at desc,id desc);
alter table public.booking_replies enable row level security;
revoke all on public.booking_replies from public, anon, authenticated;
grant select on public.booking_replies to authenticated;
grant select,insert,update on public.booking_replies to service_role;
drop policy if exists fotolp_replies_admin_read on public.booking_replies;
create policy fotolp_replies_admin_read on public.booking_replies for select to authenticated
using (exists(select 1 from public.portfolio_admins a where a.user_id=(select auth.uid())));
-- Finalize history and update booking together, without downgrading advanced statuses.
create or replace function public.fotolp_finish_booking_reply(p_id uuid,p_state text,p_reason text,p_provider_id text)
returns text language plpgsql security invoker set search_path = '' as $$
declare v_booking uuid; v_status text;
begin
  if p_state not in ('accepted','failed','unknown') or p_state is null then raise exception 'Invalid reply state'; end if;
  if p_state='accepted' and coalesce(p_provider_id,'')='' then raise exception 'Missing provider ID'; end if;
  update public.booking_replies set state=p_state,reason=p_reason,provider_id=p_provider_id,finished_at=now()
    where id=p_id and state='pending' returning booking_id into v_booking;
  if not found then raise exception 'Reply not pending'; end if;
  if p_state='accepted' then
    update public.bookings set status='contacted' where id=v_booking and status in ('new','read');
  end if;
  select status into v_status from public.bookings where id=v_booking;
  return v_status;
end $$;
revoke all on function public.fotolp_finish_booking_reply(uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.fotolp_finish_booking_reply(uuid,text,text,text) to service_role;
commit;
