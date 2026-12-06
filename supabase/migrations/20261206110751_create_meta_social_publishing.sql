create table if not exists public.meta_oauth_states (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  state_hash text not null unique,
  redirect_uri text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists meta_oauth_states_user_created_idx
  on public.meta_oauth_states(user_id, created_at desc);

create table if not exists public.meta_social_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  page_id text not null,
  page_name text not null,
  page_tasks text[] not null default '{}',
  instagram_user_id text,
  instagram_username text,
  token_ciphertext text not null,
  token_iv text not null,
  token_expires_at timestamptz,
  scopes text[] not null default '{}',
  status text not null default 'active' check (status in ('active','reconnect_required','revoked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint meta_social_connections_user_page_unique unique(user_id,page_id)
);
create index if not exists meta_social_connections_user_idx
  on public.meta_social_connections(user_id,status);

create table if not exists public.meta_publications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  page_id text not null,
  idempotency_key text not null,
  destination text not null check (destination in ('facebook','instagram')),
  status text not null check (status in ('processing','published','failed','reconnect_required')),
  claim_token text,
  caption text not null default '',
  media_path text,
  provider_post_id text,
  error_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint meta_publications_idempotency_unique unique(user_id,page_id,idempotency_key,destination)
);
create index if not exists meta_publications_user_created_idx
  on public.meta_publications(user_id,created_at desc);

alter table public.meta_oauth_states enable row level security;
alter table public.meta_social_connections enable row level security;
alter table public.meta_publications enable row level security;
revoke all on public.meta_oauth_states from public, anon, authenticated;
revoke all on public.meta_social_connections from public, anon, authenticated;
revoke all on public.meta_publications from public, anon, authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('meta-social-media','meta-social-media',false,5242880,array['image/png','image/jpeg','image/webp'])
on conflict (id) do update set public=false,file_size_limit=5242880,allowed_mime_types=array['image/png','image/jpeg','image/webp'];

comment on table public.meta_oauth_states is 'One-time, short-lived Meta OAuth state. Service role only.';
comment on table public.meta_social_connections is 'Encrypted Meta Page tokens; never exposed to browser clients.';
comment on table public.meta_publications is 'Per-destination Meta publication history and idempotency state.';
