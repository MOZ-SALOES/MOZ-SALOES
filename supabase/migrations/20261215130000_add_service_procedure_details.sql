-- Extended per-procedure information; additive and backwards-compatible.
alter table public.services
  add column if not exists procedure_details jsonb not null default '{}'::jsonb;

alter table public.services
  add column if not exists duration_minutes integer;

alter table public.services
  add column if not exists price_type text not null default 'fixed';

alter table public.services
  add constraint services_duration_minutes_valid
  check (duration_minutes is null or duration_minutes between 5 and 1440) not valid;

alter table public.services
  add constraint services_price_type_valid
  check (price_type in ('fixed','variable','from')) not valid;

alter table public.services validate constraint services_duration_minutes_valid;
alter table public.services validate constraint services_price_type_valid;
