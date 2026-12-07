-- Consolidate MOZ EMPREGO RLS policies to avoid overlapping permissive policies.
-- Anonymous visitors can only read active vacancies from active salons.
drop policy if exists beauty_job_public_read on public.beauty_job_listings;
create policy beauty_job_public_read on public.beauty_job_listings
 for select to anon
 using (status='active' and exists(select 1 from public.salons s where s.id=salon_id and s.status='active'));

drop policy if exists beauty_job_owner_read on public.beauty_job_listings;
drop policy if exists beauty_job_admin_read on public.beauty_job_listings;
create policy beauty_job_authenticated_read on public.beauty_job_listings
 for select to authenticated
 using (
   (status='active' and exists(select 1 from public.salons s where s.id=salon_id and s.status='active'))
   or exists(select 1 from public.salons s where s.id=salon_id and s.owner_id=(select auth.uid()))
   or (select private.is_admin())
 );

drop policy if exists beauty_job_owner_update on public.beauty_job_listings;
drop policy if exists beauty_job_admin_update on public.beauty_job_listings;
create policy beauty_job_authenticated_update on public.beauty_job_listings
 for update to authenticated
 using (
   exists(select 1 from public.salons s where s.id=salon_id and s.owner_id=(select auth.uid()))
   or (select private.is_admin())
 )
 with check (
   exists(select 1 from public.salons s where s.id=salon_id and s.owner_id=(select auth.uid()))
   or (select private.is_admin())
 );

drop policy if exists beauty_job_application_applicant_read on public.beauty_job_applications;
drop policy if exists beauty_job_application_employer_read on public.beauty_job_applications;
drop policy if exists beauty_job_application_admin_read on public.beauty_job_applications;
create policy beauty_job_application_authenticated_read on public.beauty_job_applications
 for select to authenticated
 using (
   applicant_id=(select auth.uid())
   or exists(select 1 from public.beauty_job_listings j join public.salons s on s.id=j.salon_id where j.id=job_id and s.owner_id=(select auth.uid()))
   or (select private.is_admin())
 );

drop policy if exists beauty_job_application_employer_update on public.beauty_job_applications;
drop policy if exists beauty_job_application_admin_update on public.beauty_job_applications;
create policy beauty_job_application_authenticated_update on public.beauty_job_applications
 for update to authenticated
 using (
   exists(select 1 from public.beauty_job_listings j join public.salons s on s.id=j.salon_id where j.id=job_id and s.owner_id=(select auth.uid()))
   or (select private.is_admin())
 )
 with check (
   exists(select 1 from public.beauty_job_listings j join public.salons s on s.id=j.salon_id where j.id=job_id and s.owner_id=(select auth.uid()))
   or (select private.is_admin())
 );
