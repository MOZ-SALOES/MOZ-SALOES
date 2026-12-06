-- Reassert the customer INSERT boundary after the original booking migration.
-- Explicitly qualify the outer appointment row to prevent a tautological service/salon comparison.
drop policy if exists appointments_customer_create on public.appointments;
create policy appointments_customer_create
on public.appointments
for insert
to authenticated
with check (
  customer_id = (select auth.uid())
  and exists (
    select 1
    from public.salons s
    where s.id = appointments.salon_id
      and s.status = 'active'
  )
  and (
    appointments.service_id is null
    or exists (
      select 1
      from public.services sv
      where sv.id = appointments.service_id
        and sv.salon_id = appointments.salon_id
        and sv.active = true
    )
  )
  and appointments.status = 'pending'
  and appointments.owner_response is null
  and appointments.proposed_appointment_date is null
  and appointments.proposed_appointment_time is null
);
