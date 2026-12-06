-- Publicações independentes do perfil/capa e mercado moderado de produtos de beleza.
create table if not exists public.salon_posts (
 id uuid primary key default gen_random_uuid(),
 salon_id uuid not null references public.salons(id) on delete cascade,
 image_path text not null,
 caption text not null check (char_length(trim(caption)) between 1 and 500),
 created_at timestamptz not null default now()
);
create index if not exists salon_posts_public_feed_idx on public.salon_posts (salon_id, created_at desc);

alter table public.salon_posts enable row level security;
grant select, insert, delete on public.salon_posts to authenticated;
grant select on public.salon_posts to anon;

drop policy if exists salon_posts_public_read on public.salon_posts;
create policy salon_posts_public_read on public.salon_posts
 for select to anon, authenticated
 using (
  exists (select 1 from public.salons s where s.id=salon_id and s.status='active')
 );
drop policy if exists salon_posts_owner_read on public.salon_posts;
create policy salon_posts_owner_read on public.salon_posts
 for select to authenticated
 using (
  exists (select 1 from public.salons s where s.id=salon_id and (s.owner_id=(select auth.uid()) or (select private.is_admin())))
 );
drop policy if exists salon_posts_owner_insert on public.salon_posts;
create policy salon_posts_owner_insert on public.salon_posts
 for insert to authenticated
 with check (
  exists (select 1 from public.salons s where s.id=salon_id and s.owner_id=(select auth.uid()) and s.status='active')
  and image_path like ((select auth.uid())::text || '/' || salon_id::text || '/posts/%')
 );
drop policy if exists salon_posts_owner_delete on public.salon_posts;
create policy salon_posts_owner_delete on public.salon_posts
 for delete to authenticated
 using (
  exists (select 1 from public.salons s where s.id=salon_id and (s.owner_id=(select auth.uid()) or (select private.is_admin())))
 );

create table if not exists public.beauty_marketplace_listings (
 id uuid primary key,
 salon_id uuid not null references public.salons(id) on delete cascade,
 owner_id uuid not null references public.profiles(id) on delete cascade,
 title text not null check (char_length(trim(title)) between 3 and 100),
 brand text,
 category text not null check (category in (
  'Cabelos e perucas','Tranças e extensões','Champôs e condicionadores',
  'Tratamentos capilares','Cosméticos e maquilhagem','Unhas e manicure',
  'Pedicure e cuidados dos pés','Barbearia','Equipamentos e mobiliário de salão',
  'Utensílios e acessórios profissionais','Higiene e descartáveis profissionais'
 )),
 description text not null check (char_length(trim(description)) between 10 and 1200),
 price_mzn numeric(12,2) not null check (price_mzn > 0),
 image_path text not null unique,
 province text not null check (char_length(trim(province)) between 2 and 80),
 district text not null check (char_length(trim(district)) between 2 and 100),
 neighborhood text not null check (char_length(trim(neighborhood)) between 2 and 120),
 address text,
 latitude double precision check (latitude is null or latitude between -90 and 90),
 longitude double precision check (longitude is null or longitude between -180 and 180),
 status text not null default 'pending' check (status in ('pending','approved','rejected','removed')),
 moderation_note text,
 reviewed_by uuid references public.profiles(id) on delete set null,
 reviewed_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check ((latitude is null) = (longitude is null))
);
create index if not exists beauty_marketplace_public_filter_idx
 on public.beauty_marketplace_listings (status, category, province, price_mzn);
create index if not exists beauty_marketplace_owner_idx
 on public.beauty_marketplace_listings (owner_id, created_at desc);
create index if not exists beauty_marketplace_product_name_idx
 on public.beauty_marketplace_listings (lower(title), lower(coalesce(brand,'')));
alter table public.beauty_marketplace_listings enable row level security;
grant select, insert, update, delete on public.beauty_marketplace_listings to authenticated;
grant select on public.beauty_marketplace_listings to anon;

drop policy if exists beauty_marketplace_public_read on public.beauty_marketplace_listings;
create policy beauty_marketplace_public_read on public.beauty_marketplace_listings
 for select to anon, authenticated
 using (
  status='approved'
  and exists (select 1 from public.salons s where s.id=salon_id and s.status='active')
 );
drop policy if exists beauty_marketplace_owner_read on public.beauty_marketplace_listings;
create policy beauty_marketplace_owner_read on public.beauty_marketplace_listings
 for select to authenticated
 using (owner_id=(select auth.uid()) or (select private.is_admin()));
drop policy if exists beauty_marketplace_owner_insert on public.beauty_marketplace_listings;
create policy beauty_marketplace_owner_insert on public.beauty_marketplace_listings
 for insert to authenticated
 with check (
  owner_id=(select auth.uid())
  and image_path like ((select auth.uid())::text || '/%')
  and status='pending'
  and reviewed_by is null
  and reviewed_at is null
  and moderation_note is null
  and exists (select 1 from public.salons s where s.id=salon_id and s.owner_id=(select auth.uid()) and s.status='active')
 );
drop policy if exists beauty_marketplace_owner_update on public.beauty_marketplace_listings;
create policy beauty_marketplace_owner_update on public.beauty_marketplace_listings
 for update to authenticated
 using (owner_id=(select auth.uid()) and status in ('pending','rejected'))
 with check (
  owner_id=(select auth.uid()) and status='pending'
  and image_path like ((select auth.uid())::text || '/%')
  and reviewed_by is null and reviewed_at is null and moderation_note is null
  and exists (select 1 from public.salons s where s.id=salon_id and s.owner_id=(select auth.uid()) and s.status='active')
 );
drop policy if exists beauty_marketplace_owner_delete on public.beauty_marketplace_listings;
create policy beauty_marketplace_owner_delete on public.beauty_marketplace_listings
 for delete to authenticated
 using (owner_id=(select auth.uid()) and status in ('pending','rejected'));
drop policy if exists beauty_marketplace_admin_update on public.beauty_marketplace_listings;
create policy beauty_marketplace_admin_update on public.beauty_marketplace_listings
 for update to authenticated
 using ((select private.is_admin()))
 with check ((select private.is_admin()));
drop policy if exists beauty_marketplace_admin_delete on public.beauty_marketplace_listings;
create policy beauty_marketplace_admin_delete on public.beauty_marketplace_listings
 for delete to authenticated
 using ((select private.is_admin()));

create table if not exists public.beauty_marketplace_reports (
 id uuid primary key default gen_random_uuid(),
 listing_id uuid not null references public.beauty_marketplace_listings(id) on delete cascade,
 reporter_id uuid not null references public.profiles(id) on delete cascade,
 reason text not null check (reason in ('Imagem imprópria','Produto fora do sector da beleza','Preço ou descrição enganosa','Produto proibido ou suspeito','Outro')),
 details text check (details is null or char_length(details)<=600),
 status text not null default 'pending' check (status in ('pending','reviewed','dismissed')),
 created_at timestamptz not null default now(),
 unique(listing_id,reporter_id)
);
create index if not exists beauty_marketplace_reports_queue_idx
 on public.beauty_marketplace_reports (status,created_at desc);
alter table public.beauty_marketplace_reports enable row level security;
grant insert, select on public.beauty_marketplace_reports to authenticated;
drop policy if exists beauty_marketplace_report_insert on public.beauty_marketplace_reports;
create policy beauty_marketplace_report_insert on public.beauty_marketplace_reports
 for insert to authenticated
 with check (
  reporter_id=(select auth.uid())
  and exists (select 1 from public.beauty_marketplace_listings l where l.id=listing_id and l.status='approved')
 );
drop policy if exists beauty_marketplace_report_read on public.beauty_marketplace_reports;
create policy beauty_marketplace_report_read on public.beauty_marketplace_reports
 for select to authenticated
 using (reporter_id=(select auth.uid()) or (select private.is_admin()));
drop policy if exists beauty_marketplace_report_admin_update on public.beauty_marketplace_reports;
create policy beauty_marketplace_report_admin_update on public.beauty_marketplace_reports
 for update to authenticated
 using ((select private.is_admin()))
 with check ((select private.is_admin()));

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('beauty-marketplace-images','beauty-marketplace-images',false,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=false,file_size_limit=5242880,allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists beauty_marketplace_images_owner_upload on storage.objects;
create policy beauty_marketplace_images_owner_upload on storage.objects
 for insert to authenticated
 with check (
  bucket_id='beauty-marketplace-images'
  and (storage.foldername(name))[1]=(select auth.uid())::text
  and exists (select 1 from public.salons s where s.owner_id=(select auth.uid()) and s.status='active')
 );
drop policy if exists beauty_marketplace_images_visible_read on storage.objects;
create policy beauty_marketplace_images_visible_read on storage.objects
 for select to anon, authenticated
 using (
  bucket_id='beauty-marketplace-images'
  and (
   exists (select 1 from public.beauty_marketplace_listings l
     where l.image_path=name and l.status='approved'
       and exists (select 1 from public.salons s where s.id=l.salon_id and s.status='active'))
   or (select auth.uid())::text=(storage.foldername(name))[1]
  )
 );
drop policy if exists beauty_marketplace_images_admin_read on storage.objects;
create policy beauty_marketplace_images_admin_read on storage.objects
 for select to authenticated
 using (bucket_id='beauty-marketplace-images' and (select private.is_admin()));
grant select on storage.objects to anon;

drop policy if exists beauty_marketplace_images_owner_delete on storage.objects;
create policy beauty_marketplace_images_owner_delete on storage.objects
 for delete to authenticated
 using (
  bucket_id='beauty-marketplace-images'
  and ((select auth.uid())::text=(storage.foldername(name))[1] or (select private.is_admin()))
 );
