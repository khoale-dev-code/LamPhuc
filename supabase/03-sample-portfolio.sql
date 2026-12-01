-- OPTIONAL: run after 02-portfolio-cms.sql only if you want editable demo rows in Admin.
-- The local reference files are included in the patch. No storage uploads or secrets needed.
-- Does not update existing rows, permissions, bookings, or users.
begin;
-- Avoid adding references to an already published real portfolio.
do $$ begin
  if exists (select 1 from public.projects where published and slug not in
    ('sample-open-air','sample-ensemble','sample-outside','sample-playback','sample-pop')) then
    raise exception 'Published portfolio already exists; sample seed cancelled.';
  end if;
  if exists (select 1 from (values ('Lifestyle'),('Editorial'),('Fashion'),('Portrait')) required(name)
    where not exists (select 1 from public.portfolio_categories c where c.name = required.name)) then
    raise exception 'Create the standard Fashion, Portrait, Editorial and Lifestyle categories in Admin before seeding.';
  end if;
end $$;
insert into public.projects(slug,title,category,cover,description,images,sort_order,published)
select slug, title, category, src, 'Reference image for layout demonstration; not verified client work.',
       jsonb_build_array(jsonb_build_object('src',src,'alt',alt)), sort_order, true
from (values
  ('sample-open-air','Demo - Open Air','Lifestyle','/images/gallery-v3/sample-01.png','Group portrait against blue sky',10),
  ('sample-ensemble','Demo - Ensemble','Editorial','/images/gallery-v3/sample-02.png','Tailored studio group portrait',20),
  ('sample-outside','Demo - Outside','Fashion','/images/gallery-v3/sample-03.png','Fashion portrait outdoors',30),
  ('sample-playback','Demo - Playback','Portrait','/images/gallery-v3/sample-04.png','Portrait with a camcorder',40),
  ('sample-pop','Demo - Pop','Portrait','/images/gallery-v3/sample-05.png','Wide-angle portrait',50)
) as seed(slug,title,category,src,alt,sort_order)
on conflict (slug) do nothing;
commit;
