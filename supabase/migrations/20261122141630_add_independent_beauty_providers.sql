alter table public.salons
  add column if not exists provider_type text not null default 'salon',
  add column if not exists service_mode text not null default 'at_location',
  add column if not exists service_address text,
  add column if not exists service_areas text;

alter table public.salons
  add constraint salons_provider_type_check
  check (provider_type in ('salon','independent'))
  not valid;
alter table public.salons validate constraint salons_provider_type_check;

alter table public.salons
  add constraint salons_service_mode_check
  check (service_mode in ('at_location','home','both'))
  not valid;
alter table public.salons validate constraint salons_service_mode_check;

comment on column public.salons.provider_type is 'salon = physical salon; independent = independent beauty professional listed in MOZ SALÕES';
comment on column public.salons.service_mode is 'at_location = serves at own work location; home = home visits; both = both modalities';
comment on column public.salons.service_address is 'Specific address where an independent provider receives customers';
comment on column public.salons.service_areas is 'Areas/neighbourhoods served for home visits';