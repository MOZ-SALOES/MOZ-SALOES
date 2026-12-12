-- Restore public directory reads for signed-in visitors without weakening owner write controls.
-- The frontend keeps the public directory available to both anon and authenticated sessions.
drop policy if exists salons_public_read_active on public.salons;
create policy salons_public_read_active
on public.salons for select
to anon, authenticated
using (status = 'active');

drop policy if exists services_public_read_active on public.services;
create policy services_public_read_active
on public.services for select
to anon, authenticated
using (
  active
  and exists (
    select 1 from public.salons s
    where s.id = services.salon_id and s.status = 'active'
  )
);

drop policy if exists salon_images_public_read on public.salon_images;
create policy salon_images_public_read
on public.salon_images for select
to anon, authenticated
using (
  exists (
    select 1 from public.salons s
    where s.id = salon_images.salon_id and s.status = 'active'
  )
);

drop policy if exists hours_public_read on public.salon_hours;
create policy hours_public_read
on public.salon_hours for select
to anon, authenticated
using (
  exists (
    select 1 from public.salons s
    where s.id = salon_hours.salon_id and s.status = 'active'
  )
);
