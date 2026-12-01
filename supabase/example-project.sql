-- Optional demonstration only. Replace sample metadata and URLs with approved work.
insert into public.projects (slug,title,category,cover,description,images,sort_order,published)
values ('example-project','Example project','Fashion','/images/frame-02.webp','Replace with your own project description.', '[{"src":"/images/frame-02.webp","alt":"Example image"}]'::jsonb,0,false)
on conflict (slug) do nothing;
