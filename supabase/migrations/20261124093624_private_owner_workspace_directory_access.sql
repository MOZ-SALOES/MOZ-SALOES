
-- Os utilizadores autenticados não navegam no directório público.
-- O directório público fica disponível apenas para visitantes sem sessão.
drop policy if exists salons_public_read_active on public.salons;
create policy salons_public_read_active
on public.salons for select to anon
using (status = 'active');

-- O proprietário autenticado continua a consultar apenas os seus salões.
drop policy if exists salons_owner_read_self on public.salons;
create policy salons_owner_read_self
on public.salons for select to authenticated
using (owner_id = (select auth.uid()) or (select private.is_admin()));

drop policy if exists services_public_read_active on public.services;
create policy services_public_read_active
on public.services for select to anon
using (
  active
  and exists (
    select 1 from public.salons s
    where s.id = services.salon_id and s.status = 'active'
  )
);

drop policy if exists salon_images_public_read on public.salon_images;
create policy salon_images_public_read
on public.salon_images for select to anon
using (
  exists (
    select 1 from public.salons s
    where s.id = salon_images.salon_id and s.status = 'active'
  )
);

drop policy if exists hours_public_read on public.salon_hours;
create policy hours_public_read
on public.salon_hours for select to anon
using (
  exists (
    select 1 from public.salons s
    where s.id = salon_hours.salon_id and s.status = 'active'
  )
);

drop policy if exists promotions_public_read_active on public.promotions;
create policy promotions_public_read_active
on public.promotions for select to anon
using (active or (select private.is_admin()));

drop policy if exists promotion_salons_public_read on public.promotion_salons;
create policy promotion_salons_public_read
on public.promotion_salons for select to anon
using (
  exists (
    select 1 from public.promotions p
    where p.id = promotion_salons.promotion_id and p.active
  )
  or (select private.is_admin())
);

drop policy if exists reviews_public_read on public.reviews;
create policy reviews_public_read
on public.reviews for select to anon
using (status = 'published');
