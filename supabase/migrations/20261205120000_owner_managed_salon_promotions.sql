-- Promoções próprias dos salões, com calendário público e métricas agregadas.
-- Não activa pagamentos, não altera marcações existentes e mantém as promoções da plataforma.

alter table public.promotions
  add column if not exists salon_id uuid references public.salons(id) on delete cascade,
  add column if not exists owner_id uuid references public.profiles(id) on delete cascade,
  add column if not exists service_id uuid references public.services(id) on delete set null,
  add column if not exists promo_text text,
  add column if not exists promo_code text,
  add column if not exists terms text,
  add column if not exists max_redemptions integer,
  add column if not exists redemption_count integer not null default 0,
  add column if not exists updated_at timestamptz not null default now();

alter table public.promotions enable row level security;

alter table public.promotions
  drop constraint if exists promotions_max_redemptions_check,
  add constraint promotions_max_redemptions_check
    check (max_redemptions is null or (max_redemptions > 0 and max_redemptions >= redemption_count)),
  drop constraint if exists promotions_redemption_count_check,
  add constraint promotions_redemption_count_check
    check (redemption_count >= 0),
  drop constraint if exists promotions_owner_dates_check,
  add constraint promotions_owner_dates_check
    check (salon_id is null or (starts_at is not null and ends_at is not null and ends_at > starts_at));

create index if not exists promotions_salon_active_dates_idx
  on public.promotions(salon_id, active, starts_at, ends_at)
  where salon_id is not null;
create index if not exists promotions_owner_created_idx
  on public.promotions(owner_id, created_at desc)
  where owner_id is not null;

-- As promoções da plataforma continuam administradas pela equipa.
-- Cada proprietário só pode gerir promoções associadas a um salão seu.
drop policy if exists promotions_public_read_active on public.promotions;
create policy promotions_public_read_active
  on public.promotions for select to anon, authenticated
  using (
    active = true
    and (starts_at is null or starts_at <= now())
    and (ends_at is null or ends_at > now())
    and (max_redemptions is null or redemption_count < max_redemptions)
    and (salon_id is null or exists (select 1 from public.salons s where s.id = promotions.salon_id and s.status = 'active'))
  );

drop policy if exists promotions_owner_read on public.promotions;
create policy promotions_owner_read
  on public.promotions for select to authenticated
  using (owner_id = (select auth.uid()) or (select private.is_admin()));

drop policy if exists promotions_owner_insert on public.promotions;
create policy promotions_owner_insert
  on public.promotions for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and funded_by = 'salon'
    and redemption_count = 0
    and salon_id is not null
    and exists (
      select 1 from public.salons s
      where s.id = promotions.salon_id and s.owner_id = (select auth.uid()) and s.status = 'active'
    )
    and (service_id is null or exists (
      select 1 from public.services sv
      where sv.id = promotions.service_id and sv.salon_id = promotions.salon_id and sv.active = true
    ))
  );

drop policy if exists promotions_owner_update on public.promotions;
create policy promotions_owner_update
  on public.promotions for update to authenticated
  using (owner_id = (select auth.uid()) or (select private.is_admin()))
  with check (
    (select private.is_admin())
    or (
      owner_id = (select auth.uid())
      and funded_by = 'salon'
      and salon_id is not null
      and exists (
        select 1 from public.salons s
        where s.id = promotions.salon_id and s.owner_id = (select auth.uid()) and s.status = 'active'
      )
      and (service_id is null or exists (
        select 1 from public.services sv
        where sv.id = promotions.service_id and sv.salon_id = promotions.salon_id and sv.active = true
      ))
    )
  );

drop policy if exists promotions_owner_delete on public.promotions;
create policy promotions_owner_delete
  on public.promotions for delete to authenticated
  using (owner_id = (select auth.uid()) or (select private.is_admin()));

create table if not exists public.promotion_events (
  id uuid primary key default gen_random_uuid(),
  promotion_id uuid not null references public.promotions(id) on delete cascade,
  event_type text not null check (event_type in ('view','interest','whatsapp','booking','redemption')),
  created_at timestamptz not null default now()
);
create index if not exists promotion_events_promotion_created_idx
  on public.promotion_events(promotion_id, created_at desc);
create index if not exists promotion_events_promotion_type_idx
  on public.promotion_events(promotion_id, event_type, created_at desc);
alter table public.promotion_events enable row level security;

drop policy if exists promotion_events_public_insert on public.promotion_events;
create policy promotion_events_public_insert
  on public.promotion_events for insert to anon, authenticated
  with check (
    event_type in ('view','interest','whatsapp')
    and exists (
      select 1 from public.promotions p
      join public.salons s on s.id = p.salon_id
      where p.id = promotion_events.promotion_id
        and p.active = true
        and p.starts_at <= now()
        and p.ends_at > now()
        and (p.max_redemptions is null or p.redemption_count < p.max_redemptions)
        and s.status = 'active'
    )
  );

drop policy if exists promotion_events_owner_read on public.promotion_events;
create policy promotion_events_owner_read
  on public.promotion_events for select to authenticated
  using (
    exists (
      select 1 from public.promotions p
      where p.id = promotion_events.promotion_id
        and (p.owner_id = (select auth.uid()) or (select private.is_admin()))
    )
  );

revoke all on table public.promotions from public, anon;
grant select on table public.promotions to anon, authenticated;
grant insert, update, delete on public.promotions to authenticated;
grant select, insert on public.promotion_events to anon, authenticated;

-- A contagem de utilizações só pode ser alterada pela função controlada abaixo.
revoke insert on public.promotions from authenticated;
revoke insert (redemption_count) on public.promotions from authenticated;
grant insert (
  name, description, discount_type, discount_value, starts_at, ends_at,
  active, funded_by, salon_id, owner_id, service_id, promo_text, promo_code,
  terms, max_redemptions
) on public.promotions to authenticated;

revoke update on public.promotions from authenticated;
revoke update (redemption_count) on public.promotions from authenticated;
grant update (
  name, description, discount_type, discount_value, starts_at, ends_at,
  active, funded_by, salon_id, owner_id, service_id, promo_text, promo_code,
  terms, max_redemptions, updated_at
) on public.promotions to authenticated;

create or replace function private.register_promotion_redemption(p_promotion_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_count integer;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required';
  end if;

  update public.promotions p
     set redemption_count = p.redemption_count + 1,
         updated_at = now()
   where p.id = p_promotion_id
     and p.owner_id = (select auth.uid())
     and p.active = true
     and p.starts_at <= now()
     and p.ends_at > now()
     and (p.max_redemptions is null or p.redemption_count < p.max_redemptions)
  returning p.redemption_count into v_count;

  if v_count is null then
    raise exception 'Promotion not found, inactive, outside its validity period, or redemption limit reached';
  end if;

  insert into public.promotion_events(promotion_id, event_type)
  values (p_promotion_id, 'redemption');

  return v_count;
end;
$function$;
revoke all on function private.register_promotion_redemption(uuid) from public;
grant execute on function private.register_promotion_redemption(uuid) to authenticated;

create or replace function public.register_promotion_redemption(p_promotion_id uuid)
returns integer
language sql
set search_path = ''
as $function$
  select private.register_promotion_redemption(p_promotion_id);
$function$;
revoke all on function public.register_promotion_redemption(uuid) from public, anon;
grant execute on function public.register_promotion_redemption(uuid) to authenticated;

comment on table public.promotion_events is
  'Interacções agregáveis das promoções; não contém identidade, telefone, IP ou dados pessoais do visitante.';
comment on column public.promotions.redemption_count is
  'Contagem de utilizações confirmadas pelo salão; não é incrementada por cliques ou visualizações.';
