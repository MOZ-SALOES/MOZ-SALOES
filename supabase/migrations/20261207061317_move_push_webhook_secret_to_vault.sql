-- Keep the push webhook credential in Supabase Vault, never in trigger definitions.
select vault.create_secret(
  encode(gen_random_bytes(32), 'hex'),
  'moz_push_webhook_secret_v2',
  'MOZ SALOES notification push webhook authentication'
);

create or replace function private.dispatch_moz_push_notification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  webhook_secret text;
begin
  select decrypted_secret
    into webhook_secret
  from vault.decrypted_secrets
  where name = 'moz_push_webhook_secret_v2'
  order by created_at desc
  limit 1;

  if webhook_secret is null or length(webhook_secret) <> 64 then
    raise warning 'MOZ push webhook secret is unavailable; notification remains stored in-app';
    return new;
  end if;

  perform net.http_post(
    url := 'https://wxwbxvvjsgmsrukdfmzq.supabase.co/functions/v1/send-notification-push',
    body := jsonb_build_object('table', tg_table_name, 'record', to_jsonb(new)),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-moz-webhook-secret', webhook_secret
    ),
    timeout_milliseconds := 10000
  );

  return new;
end;
$$;

create or replace function public.verify_moz_push_webhook_secret(provided_secret text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  expected_secret text;
  difference integer := 0;
  position integer;
begin
  if provided_secret is null or length(provided_secret) <> 64 then
    return false;
  end if;

  select decrypted_secret
    into expected_secret
  from vault.decrypted_secrets
  where name = 'moz_push_webhook_secret_v2'
  order by created_at desc
  limit 1;

  if expected_secret is null or length(expected_secret) <> length(provided_secret) then
    return false;
  end if;

  for position in 1..length(expected_secret) loop
    difference := difference | (
      ascii(substr(expected_secret, position, 1))
      # ascii(substr(provided_secret, position, 1))
    );
  end loop;

  return difference = 0;
end;
$$;

revoke all on function public.verify_moz_push_webhook_secret(text) from public, anon, authenticated;
grant execute on function public.verify_moz_push_webhook_secret(text) to service_role;
revoke all on function private.dispatch_moz_push_notification() from public, anon, authenticated;

drop trigger if exists moz_push_user_notifications on public.user_notifications;
drop trigger if exists moz_push_admin_notifications on public.admin_notifications;

create trigger moz_push_user_notifications
after insert on public.user_notifications
for each row execute function private.dispatch_moz_push_notification();

create trigger moz_push_admin_notifications
after insert on public.admin_notifications
for each row execute function private.dispatch_moz_push_notification();
