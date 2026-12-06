-- Consolidar políticas permissivas e indexar chaves estrangeiras do MOZ MERCADO.

-- Leitura pública anónima separada da leitura autenticada para evitar políticas
-- permissivas duplicadas para o mesmo papel.
drop policy if exists salon_posts_public_read on public.salon_posts;
create policy salon_posts_public_read
 on public.salon_posts for select to anon
 using (exists (select 1 from public.salons s where s.id=salon_id and s.status='active'));

drop policy if exists salon_posts_owner_read on public.salon_posts;
create policy salon_posts_authenticated_read
 on public.salon_posts for select to authenticated
 using (
  exists (select 1 from public.salons s where s.id=salon_id and s.status='active')
  or exists (select 1 from public.salons s where s.id=salon_id and s.owner_id=(select auth.uid()))
  or (select private.is_admin())
 );

drop policy if exists beauty_marketplace_public_read on public.beauty_marketplace_listings;
create policy beauty_marketplace_public_read
 on public.beauty_marketplace_listings for select to anon
 using (
  status='approved'
  and exists (select 1 from public.salons s where s.id=salon_id and s.status='active')
 );

drop policy if exists beauty_marketplace_owner_read on public.beauty_marketplace_listings;
create policy beauty_marketplace_authenticated_read
 on public.beauty_marketplace_listings for select to authenticated
 using (
  (status='approved' and exists (select 1 from public.salons s where s.id=salon_id and s.status='active'))
  or owner_id=(select auth.uid())
  or (select private.is_admin())
 );

-- Uma política por acção: o administrador modera e o proprietário só gere
-- os seus próprios anúncios pendentes/rejeitados, sem poder forjar aprovação.
drop policy if exists beauty_marketplace_owner_update on public.beauty_marketplace_listings;
drop policy if exists beauty_marketplace_admin_update on public.beauty_marketplace_listings;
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
   and image_path like ((select auth.uid())::text || '/%')
   and reviewed_by is null
   and reviewed_at is null
   and moderation_note is null
   and exists (select 1 from public.salons s where s.id=salon_id and s.owner_id=(select auth.uid()) and s.status='active')
  )
 );

drop policy if exists beauty_marketplace_owner_delete on public.beauty_marketplace_listings;
drop policy if exists beauty_marketplace_admin_delete on public.beauty_marketplace_listings;
create policy beauty_marketplace_delete
 on public.beauty_marketplace_listings for delete to authenticated
 using (
  (select private.is_admin())
  or (owner_id=(select auth.uid()) and status in ('pending','rejected'))
 );

-- Índices de suporte às relações e à fila de moderação.
create index if not exists beauty_marketplace_listings_salon_id_idx
 on public.beauty_marketplace_listings (salon_id);
create index if not exists beauty_marketplace_listings_reviewed_by_idx
 on public.beauty_marketplace_listings (reviewed_by)
 where reviewed_by is not null;
create index if not exists beauty_marketplace_reports_reporter_id_idx
 on public.beauty_marketplace_reports (reporter_id);
