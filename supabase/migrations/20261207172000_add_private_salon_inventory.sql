-- MOZ SALÕES: stock control for salon owners.
-- Quantities only: no payments, sales ledger, supplier integration or public exposure.

create table if not exists public.salon_inventory_items (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 2 and 100),
  category text not null default 'Outros'
    check (category in ('Produtos','Materiais','Higiene','Descartáveis','Outros')),
  quantity numeric(12,3) not null default 0 check (quantity >= 0),
  unit text not null default 'unidade'
    check (unit in ('unidade','pacote','frasco','caixa','kg','g','litro','ml','par','rolo')),
  minimum_quantity numeric(12,3) not null default 0
    check (minimum_quantity >= 0 and minimum_quantity <= quantity),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists salon_inventory_owner_salon_idx
  on public.salon_inventory_items(salon_id, name);

alter table public.salon_inventory_items enable row level security;
revoke all on table public.salon_inventory_items from anon, public;
revoke all on table public.salon_inventory_items from authenticated;
grant select, delete on public.salon_inventory_items to authenticated;
grant insert (salon_id,name,category,quantity,unit,minimum_quantity)
  on public.salon_inventory_items to authenticated;
grant update (name,category,quantity,unit,minimum_quantity)
  on public.salon_inventory_items to authenticated;

drop policy if exists salon_inventory_owner_select on public.salon_inventory_items;
create policy salon_inventory_owner_select
  on public.salon_inventory_items for select to authenticated
  using (exists (
    select 1 from public.salons s
    where s.id=salon_id and s.owner_id=(select auth.uid())
  ));

drop policy if exists salon_inventory_owner_insert on public.salon_inventory_items;
create policy salon_inventory_owner_insert
  on public.salon_inventory_items for insert to authenticated
  with check (exists (
    select 1 from public.salons s
    where s.id=salon_id and s.owner_id=(select auth.uid())
  ));

drop policy if exists salon_inventory_owner_update on public.salon_inventory_items;
create policy salon_inventory_owner_update
  on public.salon_inventory_items for update to authenticated
  using (exists (
    select 1 from public.salons s
    where s.id=salon_id and s.owner_id=(select auth.uid())
  ))
  with check (exists (
    select 1 from public.salons s
    where s.id=salon_id and s.owner_id=(select auth.uid())
  ));

drop policy if exists salon_inventory_owner_delete on public.salon_inventory_items;
create policy salon_inventory_owner_delete
  on public.salon_inventory_items for delete to authenticated
  using (exists (
    select 1 from public.salons s
    where s.id=salon_id and s.owner_id=(select auth.uid())
  ));

create or replace function private.salon_inventory_touch_updated_at()
returns trigger language plpgsql set search_path = '' as $function$
begin
  new.updated_at=now();
  return new;
end;
$function$;
revoke all on function private.salon_inventory_touch_updated_at() from public,anon,authenticated;
drop trigger if exists salon_inventory_touch_updated_at on public.salon_inventory_items;
create trigger salon_inventory_touch_updated_at
  before update on public.salon_inventory_items
  for each row execute function private.salon_inventory_touch_updated_at();

comment on table public.salon_inventory_items is
  'Private stock quantities for salon owners. Never contains payment or customer data.';
