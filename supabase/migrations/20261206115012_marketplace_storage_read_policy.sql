-- Separar leitura anónima de imagens aprovadas e leitura autenticada.
drop policy if exists beauty_marketplace_images_visible_read on storage.objects;
create policy beauty_marketplace_images_visible_read
 on storage.objects for select to anon
 using (
  bucket_id='beauty-marketplace-images'
  and exists (
   select 1 from public.beauty_marketplace_listings l
   join public.salons s on s.id=l.salon_id
   where l.image_path=storage.objects.name and l.status='approved' and s.status='active'
  )
 );

drop policy if exists beauty_marketplace_images_admin_read on storage.objects;
create policy beauty_marketplace_images_authenticated_read
 on storage.objects for select to authenticated
 using (
  bucket_id='beauty-marketplace-images'
  and (
   (select private.is_admin())
   or (select auth.uid())::text=(storage.foldername(name))[1]
   or exists (
    select 1 from public.beauty_marketplace_listings l
    join public.salons s on s.id=l.salon_id
    where l.image_path=storage.objects.name and l.status='approved' and s.status='active'
   )
  )
 );
