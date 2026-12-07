-- The appointments table is created in 20261206075616.
-- Keep these indexes after the table migration so clean installs apply in order.
create index if not exists appointments_service_id_idx
  on public.appointments (service_id);

create index if not exists appointments_salon_pending_date_idx
  on public.appointments (salon_id, appointment_date, appointment_time)
  where status = 'pending';
