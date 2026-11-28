-- Notify platform administrators when a new account or salon/provider profile is registered.
-- Notification rows are private to administrators through the existing RLS policies.
-- The push webhook sends only a generic lock-screen message; details remain in the admin center.

create or replace function private.notify_admin_new_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if new.role is distinct from 'admin' then
    insert into public.admin_notifications
      (recipient_id, notification_type, title, message, actor_id, entity_type, entity_id, metadata)
    select p.id,
           'user_registered',
           'Nova conta registada',
           'Foi criada uma nova conta no MOZ SALÕES.',
           new.id,
           'profile',
           new.id,
           jsonb_build_object('profile_id', new.id, 'role', new.role)
      from public.profiles p
     where p.role = 'admin'
       and p.id is distinct from new.id;
  end if;
  return new;
end;
$function$;

revoke all on function private.notify_admin_new_profile() from public, anon, authenticated;

drop trigger if exists notify_admin_new_profile on public.profiles;
create trigger notify_admin_new_profile
after insert on public.profiles
for each row execute function private.notify_admin_new_profile();

create or replace function private.notify_admin_new_salon()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if new.owner_id is not null then
    insert into public.admin_notifications
      (recipient_id, notification_type, title, message, actor_id, entity_type, entity_id, metadata)
    select p.id,
           'salon_registered',
           'Novo salão ou profissional registado',
           'Foi registado um novo perfil: ' || coalesce(new.name, 'Sem nome') || '.',
           new.owner_id,
           'salon',
           new.id,
           jsonb_build_object(
             'salon_id', new.id,
             'owner_id', new.owner_id,
             'status', new.status,
             'provider_type', new.provider_type
           )
      from public.profiles p
     where p.role = 'admin';
  end if;
  return new;
end;
$function$;

revoke all on function private.notify_admin_new_salon() from public, anon, authenticated;

drop trigger if exists notify_admin_new_salon on public.salons;
create trigger notify_admin_new_salon
after insert on public.salons
for each row execute function private.notify_admin_new_salon();
