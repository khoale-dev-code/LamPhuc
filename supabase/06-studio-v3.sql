-- FotoLP 3.0. Run after 02, 04, 05 migrations. Existing projects, storage, accounts remain intact.
begin;
alter table public.projects alter column category drop not null;
create or replace function public.fotolp_studio_delete_category(source_slug text, target_slug text default null)
returns void language plpgsql security invoker set search_path = '' as $$
declare old_name text; new_name text;
begin
  if not exists (select 1 from public.portfolio_admins where user_id=(select auth.uid())) then raise exception 'Admin access required' using errcode='42501'; end if;
  lock table public.portfolio_categories in share row exclusive mode;
  lock table public.projects in share row exclusive mode;
  select name into old_name from public.portfolio_categories where slug=source_slug;
  if not found then raise exception 'Category no longer exists'; end if;
  if target_slug is not null then
    if target_slug=source_slug then raise exception 'Choose a different category'; end if;
    select name into new_name from public.portfolio_categories where slug=target_slug;
    if not found then raise exception 'Target category no longer exists'; end if;
  end if;
  update public.projects set category=new_name where category=old_name;
  delete from public.portfolio_categories where slug=source_slug;
end; $$;
revoke all on function public.fotolp_studio_delete_category(text,text) from public, anon, authenticated;
grant execute on function public.fotolp_studio_delete_category(text,text) to authenticated;
create table if not exists public.portfolio_site (
 id integer primary key check(id=1),
 brand text not null default 'FUCCCNGUYN' check(char_length(btrim(brand)) between 1 and 40),
 photographer text not null default 'Lâm Phúc' check(char_length(btrim(photographer)) between 1 and 100),
 location text not null default 'Saigon, Vietnam' check(char_length(location)<=100),
 email text not null default '' check(char_length(email)<=254),
 instagram text not null default 'https://www.instagram.com/fucccnguyn/' check(char_length(instagram)<=500),
 behance text not null default 'https://www.behance.net/lmphcnguyn' check(char_length(behance)<=500),
 contact_note text not null default 'Portfolio and booking enquiries welcome.' check(char_length(contact_note)<=500),
 columns integer not null default 4 check(columns in (3,4,5))
);
insert into public.portfolio_site(id) values(1) on conflict(id) do nothing;
alter table public.portfolio_site enable row level security;
revoke all on public.portfolio_site from public, anon, authenticated;
grant select on public.portfolio_site to anon, authenticated;
grant update on public.portfolio_site to authenticated;
drop policy if exists fotolp_site_read on public.portfolio_site;
create policy fotolp_site_read on public.portfolio_site for select to anon,authenticated using(true);
drop policy if exists fotolp_site_admin on public.portfolio_site;
create policy fotolp_site_admin on public.portfolio_site for update to authenticated using(exists(select 1 from public.portfolio_admins where user_id=(select auth.uid()))) with check(exists(select 1 from public.portfolio_admins where user_id=(select auth.uid())));
-- Keep existing Storage settings. Verify project and bucket upload limits in Dashboard.
commit;
