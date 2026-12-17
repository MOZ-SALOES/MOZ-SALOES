#!/usr/bin/env bash
set -euo pipefail

db_url="$(supabase status -o env | sed -n 's/^DB_URL=//p' | tr -d '"')"
if [[ -z "$db_url" ]]; then
  echo "::error::Could not resolve the local Supabase DB_URL."
  exit 1
fi

mapfile -t migrations < <(find supabase/migrations -maxdepth 1 -type f -name '*.sql' | sort)
if [[ "${#migrations[@]}" -eq 0 ]]; then
  echo "::error::No migration SQL files were found."
  exit 1
fi

for migration in "${migrations[@]}"; do
  if [[ "$(basename "$migration")" == "20261121170000_seed_real_maputo_salons_pending.sql" ]]; then
    echo "Creating a CI-only administrator before the Maputo reference-data migration."
    psql "$db_url" -v ON_ERROR_STOP=1 <<'SQL'
insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at
)
values (
  '00000000-0000-4000-8000-000000000001',
  '00000000-0000-0000-0000-000000000000',
  'authenticated',
  'authenticated',
  'miltonjustino888@gmail.com',
  '',
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{"full_name":"MOZ SALOES CI"}'::jsonb,
  now(),
  now()
)
on conflict (id) do nothing;

do $$
begin
  if not exists (
    select 1 from public.profiles
    where lower(email) = 'miltonjustino888@gmail.com'
      and role = 'admin'
  ) then
    raise exception 'CI administrator profile was not created by the auth trigger';
  end if;
end
$$;
SQL
  fi

  echo "Applying $migration"
  psql "$db_url" -v ON_ERROR_STOP=1 -f "$migration"
done

psql "$db_url" -v ON_ERROR_STOP=1 <<'SQL'
do $assert$
begin
  if to_regclass('public.push_subscriptions') is null then
    raise exception 'Fresh install is missing public.push_subscriptions';
  end if;
  if to_regclass('public.promotions') is null then
    raise exception 'Fresh install is missing public.promotions';
  end if;
  if to_regprocedure('public.verify_moz_push_webhook_secret(text)') is null then
    raise exception 'Fresh install is missing push webhook verification';
  end if;
  if not exists (select 1 from pg_indexes where schemaname='public' and indexname='appointments_service_id_idx') then
    raise exception 'Fresh install is missing appointments_service_id_idx';
  end if;
  if not exists (select 1 from pg_indexes where schemaname='public' and indexname='appointments_salon_pending_date_idx') then
    raise exception 'Fresh install is missing appointments_salon_pending_date_idx';
  end if;

  -- Each target table must have exactly one authenticated SELECT policy and
  -- retain one anonymous public SELECT policy after policy consolidation.
  if exists (
    select 1
    from (values
      ('moz_impact_projects'),
      ('moz_partners'),
      ('salons'),
      ('salon_hours'),
      ('salon_images'),
      ('services')
    ) as target(table_name)
    cross join lateral (
      select
        count(*) filter (
          where cmd in ('SELECT', 'ALL') and 'authenticated' = any(roles)
        ) as authenticated_read_policies,
        count(*) filter (
          where cmd = 'SELECT' and 'anon' = any(roles)
        ) as anonymous_read_policies
      from pg_policies
      where schemaname = 'public' and tablename = target.table_name
    ) as policy_counts
    where authenticated_read_policies <> 1
       or anonymous_read_policies <> 1
  ) then
    raise exception 'Public read policy consolidation failed or removed anonymous access';
  end if;

  -- Splitting former ALL policies must preserve authenticated owner/admin writes.
  if exists (
    select 1
    from (values ('salon_hours'), ('salon_images'), ('services')) as target(table_name)
    cross join (values ('INSERT'), ('UPDATE'), ('DELETE')) as action(command)
    where not exists (
      select 1
      from pg_policies p
      where p.schemaname = 'public'
        and p.tablename = target.table_name
        and p.cmd = action.command
        and 'authenticated' = any(p.roles)
    )
  ) then
    raise exception 'Owner/admin write policy missing after public read policy consolidation';
  end if;
end
$assert$;
SQL

echo "All ${#migrations[@]} migration files applied successfully to the clean local database."
