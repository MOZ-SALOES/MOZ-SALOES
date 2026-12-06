create table if not exists public.ai_image_generation_usage (
  scope text not null check (scope in ('user','global')),
  user_id uuid references auth.users(id) on delete cascade,
  usage_date date not null,
  generation_count integer not null default 0 check (generation_count >= 0),
  updated_at timestamptz not null default now(),
  constraint ai_image_generation_usage_scope_user_check
    check ((scope = 'user' and user_id is not null) or (scope = 'global' and user_id is null))
);

create unique index if not exists ai_image_generation_usage_user_day
  on public.ai_image_generation_usage (user_id, usage_date)
  where scope = 'user';
create unique index if not exists ai_image_generation_usage_global_day
  on public.ai_image_generation_usage (usage_date)
  where scope = 'global';

alter table public.ai_image_generation_usage enable row level security;
revoke all on public.ai_image_generation_usage from public, anon, authenticated;

create or replace function public.reserve_ai_image_generation(
  p_user_id uuid,
  p_usage_date date,
  p_user_limit integer,
  p_global_limit integer
) returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_count integer;
begin
  if p_user_id is null or p_usage_date is null or p_user_limit < 1 or p_global_limit < 1 then
    return false;
  end if;

  insert into public.ai_image_generation_usage(scope, user_id, usage_date, generation_count)
  values ('global', null, p_usage_date, 1)
  on conflict (usage_date) where scope = 'global'
  do update set generation_count = public.ai_image_generation_usage.generation_count + 1,
                updated_at = now()
  where public.ai_image_generation_usage.generation_count < p_global_limit
  returning generation_count into v_count;

  if v_count is null then return false; end if;

  insert into public.ai_image_generation_usage(scope, user_id, usage_date, generation_count)
  values ('user', p_user_id, p_usage_date, 1)
  on conflict (user_id, usage_date) where scope = 'user'
  do update set generation_count = public.ai_image_generation_usage.generation_count + 1,
                updated_at = now()
  where public.ai_image_generation_usage.generation_count < p_user_limit
  returning generation_count into v_count;

  if v_count is null then
    update public.ai_image_generation_usage
       set generation_count = greatest(0, generation_count - 1), updated_at = now()
     where scope = 'global' and usage_date = p_usage_date and generation_count > 0;
    return false;
  end if;
  return true;
end;
$function$;

create or replace function public.release_ai_image_generation(
  p_user_id uuid,
  p_usage_date date
) returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  update public.ai_image_generation_usage
     set generation_count = greatest(0, generation_count - 1), updated_at = now()
   where scope = 'user' and user_id = p_user_id and usage_date = p_usage_date and generation_count > 0;
  update public.ai_image_generation_usage
     set generation_count = greatest(0, generation_count - 1), updated_at = now()
   where scope = 'global' and user_id is null and usage_date = p_usage_date and generation_count > 0;
end;
$function$;

revoke all on function public.reserve_ai_image_generation(uuid,date,integer,integer) from public, anon, authenticated;
revoke all on function public.release_ai_image_generation(uuid,date) from public, anon, authenticated;
grant execute on function public.reserve_ai_image_generation(uuid,date,integer,integer) to service_role;
grant execute on function public.release_ai_image_generation(uuid,date) to service_role;

comment on table public.ai_image_generation_usage is
  'Daily AI image generation counters. Prompts and generated image contents are not stored here.';
