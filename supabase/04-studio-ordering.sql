-- Run once after 02-portfolio-cms.sql. No rows are changed by installation.
begin;
create or replace function public.fotolp_studio_reorder(kind text, ordered_slugs text[])
returns void language plpgsql security invoker set search_path = '' as $$
declare total bigint; matched bigint;
begin
  if not exists (select 1 from public.portfolio_admins where user_id = (select auth.uid())) then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  if ordered_slugs is null or cardinality(ordered_slugs) > 10000 or exists(select 1 from unnest(ordered_slugs) s where s is null) or (select count(distinct s) from unnest(ordered_slugs) s) <> cardinality(ordered_slugs) then raise exception 'Invalid order'; end if;
  if kind = 'categories' then
    lock table public.portfolio_categories in share row exclusive mode;
    select count(*) into total from public.portfolio_categories;
    select count(*) into matched from public.portfolio_categories where slug = any(ordered_slugs);
    if total <> cardinality(ordered_slugs) or matched <> total then raise exception 'Danh sach da thay doi; tai lai va thu lai'; end if;
    update public.portfolio_categories c set sort_order = (s.n * 10)::integer from unnest(ordered_slugs) with ordinality as s(slug,n) where c.slug = s.slug;
  elsif kind = 'projects' then
    lock table public.projects in share row exclusive mode;
    select count(*) into total from public.projects;
    select count(*) into matched from public.projects where slug = any(ordered_slugs);
    if total <> cardinality(ordered_slugs) or matched <> total then raise exception 'Danh sach da thay doi; tai lai va thu lai'; end if;
    update public.projects p set sort_order = (s.n * 10)::integer from unnest(ordered_slugs) with ordinality as s(slug,n) where p.slug = s.slug;
  else raise exception 'Invalid order kind'; end if;
end; $$;
create or replace function public.fotolp_studio_delete_category(source_slug text, target_slug text default null)
returns void language plpgsql security invoker set search_path = '' as $$
declare old_name text; new_name text;
begin
  if not exists (select 1 from public.portfolio_admins where user_id = (select auth.uid())) then raise exception 'Admin access required' using errcode = '42501'; end if;
  lock table public.portfolio_categories in share row exclusive mode;
  select name into old_name from public.portfolio_categories where slug=source_slug;
  if not found then raise exception 'Category no longer exists'; end if;
  if target_slug is not null then
    if target_slug=source_slug then raise exception 'Choose a different category'; end if;
    select name into new_name from public.portfolio_categories where slug=target_slug;
    if not found then raise exception 'Target category no longer exists'; end if;
    update public.projects set category=new_name where category=old_name;
  end if;
  -- Existing FK prevents deletion if any project still uses this category.
  delete from public.portfolio_categories where slug=source_slug;
end; $$;
revoke all on function public.fotolp_studio_reorder(text,text[]) from public, anon, authenticated;
revoke all on function public.fotolp_studio_delete_category(text,text) from public, anon, authenticated;
grant execute on function public.fotolp_studio_reorder(text,text[]) to authenticated;
grant execute on function public.fotolp_studio_delete_category(text,text) to authenticated;
commit;
