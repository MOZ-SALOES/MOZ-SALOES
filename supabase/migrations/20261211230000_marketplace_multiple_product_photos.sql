-- Galeria multi-fotografia para cada anúncio do MOZ MERCADO.
-- Mantém image_path como capa para compatibilidade com clientes anteriores.
alter table public.beauty_marketplace_listings
 add column if not exists image_paths text[] not null default '{}';

do $$
begin
 if not exists (
  select 1 from pg_constraint
  where conname='beauty_marketplace_image_paths_limit'
    and conrelid='public.beauty_marketplace_listings'::regclass
 ) then
  alter table public.beauty_marketplace_listings
   add constraint beauty_marketplace_image_paths_limit
   check (
    cardinality(image_paths)<=7
    and array_position(image_paths,null) is null
    and not (image_path=any(image_paths))
   );
 end if;
end $$;

-- O vendedor só pode associar imagens que carregou na pasta do seu próprio
-- utilizador e do anúncio correspondente. A administração mantém a moderação.
drop policy if exists beauty_marketplace_owner_insert on public.beauty_marketplace_listings;
create policy beauty_marketplace_owner_insert
 on public.beauty_marketplace_listings for insert to authenticated
 with check (
  owner_id=(select auth.uid())
  and image_path like ((select auth.uid())::text || '/' || id::text || '/%')
  and cardinality(image_paths)<=7
  and not exists (
   select 1 from unnest(image_paths) as photo(path)
   where photo.path not like ((select auth.uid())::text || '/' || id::text || '/%')
  )
  and status='pending'
  and reviewed_by is null
  and reviewed_at is null
  and moderation_note is null
  and exists (
   select 1 from public.salons s
   where s.id=salon_id and s.owner_id=(select auth.uid()) and s.status='active'
  )
 );

drop policy if exists beauty_marketplace_update on public.beauty_marketplace_listings;
create policy beauty_marketplace_update
 on public.beauty_marketplace_listings for update to authenticated
 using (
  (select private.is_admin())
  or (owner_id=(select auth.uid()) and status in ('pending','rejected'))
 )
 with check (
  (select private.is_admin())
  or (
   owner_id=(select auth.uid())
   and status='pending'
   and image_path like ((select auth.uid())::text || '/' || id::text || '/%')
   and cardinality(image_paths)<=7
   and not exists (
    select 1 from unnest(image_paths) as photo(path)
    where photo.path not like ((select auth.uid())::text || '/' || id::text || '/%')
   )
   and reviewed_by is null
   and reviewed_at is null
   and moderation_note is null
   and exists (
    select 1 from public.salons s
    where s.id=salon_id and s.owner_id=(select auth.uid()) and s.status='active'
   )
  )
 );

-- Permitir ler apenas fotografias ligadas a anúncios aprovados e activos.
drop policy if exists beauty_marketplace_images_visible_read on storage.objects;
create policy beauty_marketplace_images_visible_read
 on storage.objects for select to anon
 using (
  bucket_id='beauty-marketplace-images'
  and exists (
   select 1 from public.beauty_marketplace_listings l
   join public.salons s on s.id=l.salon_id
   where (l.image_path=storage.objects.name or storage.objects.name=any(l.image_paths))
    and l.status='approved'
    and s.status='active'
    and (storage.foldername(storage.objects.name))[1]=l.owner_id::text
    and (storage.foldername(storage.objects.name))[2]=l.id::text
  )
 );

drop policy if exists beauty_marketplace_images_authenticated_read on storage.objects;
create policy beauty_marketplace_images_authenticated_read
 on storage.objects for select to authenticated
 using (
  bucket_id='beauty-marketplace-images'
  and (
   (select private.is_admin())
   or (select auth.uid())::text=(storage.foldername(storage.objects.name))[1]
   or exists (
    select 1 from public.beauty_marketplace_listings l
    join public.salons s on s.id=l.salon_id
    where (l.image_path=storage.objects.name or storage.objects.name=any(l.image_paths))
     and l.status='approved'
     and s.status='active'
     and (storage.foldername(storage.objects.name))[1]=l.owner_id::text
     and (storage.foldername(storage.objects.name))[2]=l.id::text
   )
  )
 );

revoke select on public.beauty_marketplace_listings from anon, authenticated, public;
grant select (
 id, salon_id, title, brand, category, description, price_mzn,
 image_path, image_paths, province, district, neighborhood, address,
 latitude, longitude, status, created_at, updated_at
) on public.beauty_marketplace_listings to anon;
grant select (
 id, salon_id, title, brand, category, description, price_mzn,
 image_path, image_paths, province, district, neighborhood, address,
 latitude, longitude, status, moderation_note, created_at, updated_at
) on public.beauty_marketplace_listings to authenticated;
