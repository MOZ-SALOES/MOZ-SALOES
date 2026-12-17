-- Remove overlapping authenticated SELECT policies while preserving the exact
-- public visibility and owner/administrator access rules.
-- Write permissions remain unchanged; former ALL policies are split by command.

-- Public impact projects: anonymous visitors see public active/open/completed rows;
-- authenticated administrators additionally retain access to all rows.
drop policy if exists moz_impact_projects_admin_select on public.moz_impact_projects;
drop policy if exists moz_impact_projects_public_select on public.moz_impact_projects;
create policy moz_impact_projects_public_select
  on public.moz_impact_projects for select to anon
  using (is_public = true and status in ('open', 'active', 'completed'));
create policy moz_impact_projects_authenticated_select
  on public.moz_impact_projects for select to authenticated
  using (
    (select private.is_admin())
    or (is_public = true and status in ('open', 'active', 'completed'))
  );

-- Partners: anonymous visitors see public active partners; admins can see all.
drop policy if exists moz_partners_admin_select on public.moz_partners;
drop policy if exists moz_partners_public_select on public.moz_partners;
create policy moz_partners_public_select
  on public.moz_partners for select to anon
  using (is_public = true and status = 'active');
create policy moz_partners_authenticated_select
  on public.moz_partners for select to authenticated
  using (
    (select private.is_admin())
    or (is_public = true and status = 'active')
  );

-- Salons: authenticated owners/admins retain private rows; all visitors see active salons.
drop policy if exists salons_owner_read_self on public.salons;
drop policy if exists salons_public_read_active on public.salons;
create policy salons_public_read_active
  on public.salons for select to anon
  using (status = 'active');
create policy salons_authenticated_read
  on public.salons for select to authenticated
  using (
    owner_id = (select auth.uid())
    or (select private.is_admin())
    or status = 'active'
  );

-- Hours: public rows are visible only for active salons; owners/admins retain access
-- to their own/private rows. Split the former ALL write policy to avoid SELECT overlap.
drop policy if exists hours_owner_manage on public.salon_hours;
drop policy if exists hours_public_read on public.salon_hours;
create policy hours_public_read
  on public.salon_hours for select to anon
  using (
    exists (
      select 1 from public.salons s
      where s.id = salon_hours.salon_id and s.status = 'active'
    )
  );
create policy hours_authenticated_read
  on public.salon_hours for select to authenticated
  using (
    (select private.is_admin())
    or exists (
      select 1 from public.salons s
      where s.id = salon_hours.salon_id
        and (s.owner_id = (select auth.uid()) or s.status = 'active')
    )
  );
create policy hours_owner_insert
  on public.salon_hours for insert to authenticated
  with check (
    (select private.is_admin())
    or exists (
      select 1 from public.salons s
      where s.id = salon_hours.salon_id and s.owner_id = (select auth.uid())
    )
  );
create policy hours_owner_update
  on public.salon_hours for update to authenticated
  using (
    (select private.is_admin())
    or exists (
      select 1 from public.salons s
      where s.id = salon_hours.salon_id and s.owner_id = (select auth.uid())
    )
  )
  with check (
    (select private.is_admin())
    or exists (
      select 1 from public.salons s
      where s.id = salon_hours.salon_id and s.owner_id = (select auth.uid())
    )
  );
create policy hours_owner_delete
  on public.salon_hours for delete to authenticated
  using (
    (select private.is_admin())
    or exists (
      select 1 from public.salons s
      where s.id = salon_hours.salon_id and s.owner_id = (select auth.uid())
    )
  );

-- Salon images: same public/private visibility and owner/admin write scope as before.
drop policy if exists salon_images_owner_manage on public.salon_images;
drop policy if exists salon_images_public_read on public.salon_images;
create policy salon_images_public_read
  on public.salon_images for select to anon
  using (
    exists (
      select 1 from public.salons s
      where s.id = salon_images.salon_id and s.status = 'active'
    )
  );
create policy salon_images_authenticated_read
  on public.salon_images for select to authenticated
  using (
    (select private.is_admin())
    or exists (
      select 1 from public.salons s
      where s.id = salon_images.salon_id
        and (s.owner_id = (select auth.uid()) or s.status = 'active')
    )
  );
create policy salon_images_owner_insert
  on public.salon_images for insert to authenticated
  with check (
    (select private.is_admin())
    or exists (
      select 1 from public.salons s
      where s.id = salon_images.salon_id and s.owner_id = (select auth.uid())
    )
  );
create policy salon_images_owner_update
  on public.salon_images for update to authenticated
  using (
    (select private.is_admin())
    or exists (
      select 1 from public.salons s
      where s.id = salon_images.salon_id and s.owner_id = (select auth.uid())
    )
  )
  with check (
    (select private.is_admin())
    or exists (
      select 1 from public.salons s
      where s.id = salon_images.salon_id and s.owner_id = (select auth.uid())
    )
  );
create policy salon_images_owner_delete
  on public.salon_images for delete to authenticated
  using (
    (select private.is_admin())
    or exists (
      select 1 from public.salons s
      where s.id = salon_images.salon_id and s.owner_id = (select auth.uid())
    )
  );

-- Services: public visitors see active services at active salons; owners/admins retain
-- access to their own rows, including inactive services. Writes keep the old owner scope.
drop policy if exists services_owner_manage on public.services;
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
create policy services_authenticated_read
  on public.services for select to authenticated
  using (
    (select private.is_admin())
    or exists (
      select 1 from public.salons s
      where s.id = services.salon_id
        and (
          s.owner_id = (select auth.uid())
          or (services.active and s.status = 'active')
        )
    )
  );
create policy services_owner_insert
  on public.services for insert to authenticated
  with check (
    (select private.is_admin())
    or exists (
      select 1 from public.salons s
      where s.id = services.salon_id and s.owner_id = (select auth.uid())
    )
  );
create policy services_owner_update
  on public.services for update to authenticated
  using (
    (select private.is_admin())
    or exists (
      select 1 from public.salons s
      where s.id = services.salon_id and s.owner_id = (select auth.uid())
    )
  )
  with check (
    (select private.is_admin())
    or exists (
      select 1 from public.salons s
      where s.id = services.salon_id and s.owner_id = (select auth.uid())
    )
  );
create policy services_owner_delete
  on public.services for delete to authenticated
  using (
    (select private.is_admin())
    or exists (
      select 1 from public.salons s
      where s.id = services.salon_id and s.owner_id = (select auth.uid())
    )
  );
