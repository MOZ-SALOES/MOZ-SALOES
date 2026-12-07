
create table if not exists public.admin_notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  notification_type text not null check (notification_type in ('user_registered','salon_registered','service_added')),
  title text not null,
  message text not null,
  actor_id uuid references public.profiles(id) on delete set null,
  entity_type text,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists admin_notifications_recipient_created_idx
  on public.admin_notifications (recipient_id, created_at desc);
create index if not exists admin_notifications_unread_idx
  on public.admin_notifications (recipient_id, created_at desc)
  where read_at is null;

alter table public.admin_notifications enable row level security;

grant select, update, delete on public.admin_notifications to authenticated;

drop policy if exists admin_notifications_admin_read on public.admin_notifications;
create policy admin_notifications_admin_read
  on public.admin_notifications for select to authenticated
  using (recipient_id = (select auth.uid()) and (select private.is_admin()));

drop policy if exists admin_notifications_admin_update on public.admin_notifications;
create policy admin_notifications_admin_update
  on public.admin_notifications for update to authenticated
  using (recipient_id = (select auth.uid()) and (select private.is_admin()))
  with check (recipient_id = (select auth.uid()) and (select private.is_admin()));

drop policy if exists admin_notifications_admin_delete on public.admin_notifications;
create policy admin_notifications_admin_delete
  on public.admin_notifications for delete to authenticated
  using (recipient_id = (select auth.uid()) and (select private.is_admin()));

create or replace function private.create_admin_notification()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_actor_id uuid;
  v_entity_id uuid;
  v_entity_type text;
  v_type text;
  v_title text;
  v_message text;
  v_name text;
  v_extra jsonb := '{}'::jsonb;
begin
  if tg_table_name = 'profiles' then
    if coalesce(to_jsonb(new)->>'role', 'customer') = 'admin' then
      return new;
    end if;
    v_actor_id := (to_jsonb(new)->>'id')::uuid;
    v_entity_id := v_actor_id;
    v_entity_type := 'profile';
    v_type := 'user_registered';
    v_name := coalesce(nullif(to_jsonb(new)->>'full_name',''), 'Novo utilizador');
    v_title := 'Novo registo de utilizador';
    v_message := v_name || ' criou uma conta no MOZ SALÕES.';
    v_extra := jsonb_build_object('email', to_jsonb(new)->>'email', 'phone', to_jsonb(new)->>'phone', 'role', to_jsonb(new)->>'role');

  elsif tg_table_name = 'salons' then
    v_actor_id := (to_jsonb(new)->>'owner_id')::uuid;
    v_entity_id := (to_jsonb(new)->>'id')::uuid;
    v_entity_type := 'salon';
    v_type := 'salon_registered';
    v_name := coalesce(nullif(to_jsonb(new)->>'name',''), 'Novo salão/profissional');
    v_title := 'Nova inscrição de salão/profissional';
    v_message := v_name || ' submeteu uma inscrição para o directório.';
    v_extra := jsonb_build_object('provider_type', to_jsonb(new)->>'provider_type', 'province', to_jsonb(new)->>'province', 'district', to_jsonb(new)->>'district');

  elsif tg_table_name = 'services' then
    select s.owner_id, s.name into v_actor_id, v_name
      from public.salons s
      where s.id = (to_jsonb(new)->>'salon_id')::uuid;
    v_entity_id := (to_jsonb(new)->>'id')::uuid;
    v_entity_type := 'service';
    v_type := 'service_added';
    v_title := 'Novo serviço adicionado';
    v_message := coalesce(to_jsonb(new)->>'name', 'Um serviço') || ' foi adicionado ao perfil de ' || coalesce(v_name, 'um salão/profissional') || '.';
    v_extra := jsonb_build_object('salon_id', to_jsonb(new)->>'salon_id', 'service_name', to_jsonb(new)->>'name');
  else
    return new;
  end if;

  insert into public.admin_notifications
    (recipient_id, notification_type, title, message, actor_id, entity_type, entity_id, metadata)
  select p.id, v_type, v_title, v_message, v_actor_id, v_entity_type, v_entity_id, v_extra
  from public.profiles p
  where p.role = 'admin';

  return new;
end;
$$;

revoke all on function private.create_admin_notification() from public, anon, authenticated;

drop trigger if exists notify_admin_new_profile on public.profiles;
create trigger notify_admin_new_profile
  after insert on public.profiles
  for each row execute function private.create_admin_notification();

drop trigger if exists notify_admin_new_salon on public.salons;
create trigger notify_admin_new_salon
  after insert on public.salons
  for each row execute function private.create_admin_notification();

drop trigger if exists notify_admin_new_service on public.services;
create trigger notify_admin_new_service
  after insert on public.services
  for each row execute function private.create_admin_notification();

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'admin_notifications'
  ) then
    alter publication supabase_realtime add table public.admin_notifications;
  end if;
end $$;
