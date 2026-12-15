-- Interacções sociais leves para a comunidade: seguir salões, gostar e comentar publicações.
-- Sem uploads, Realtime, triggers de notificação ou novos serviços externos.

create table if not exists public.salon_follows (
  user_id uuid not null references public.profiles(id) on delete cascade,
  salon_id uuid not null references public.salons(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, salon_id)
);
create index if not exists salon_follows_salon_idx on public.salon_follows (salon_id, user_id);
alter table public.salon_follows enable row level security;
revoke all on table public.salon_follows from public, anon, authenticated;
grant select, insert, delete on table public.salon_follows to authenticated;

drop policy if exists salon_follows_read_self on public.salon_follows;
create policy salon_follows_read_self on public.salon_follows
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists salon_follows_insert_self on public.salon_follows;
create policy salon_follows_insert_self on public.salon_follows
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.salons s where s.id = salon_id and s.status = 'active')
  );
drop policy if exists salon_follows_delete_self on public.salon_follows;
create policy salon_follows_delete_self on public.salon_follows
  for delete to authenticated using (user_id = (select auth.uid()));

create table if not exists public.salon_post_likes (
  post_id uuid not null references public.salon_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
alter table public.salon_post_likes enable row level security;
revoke all on table public.salon_post_likes from public, anon, authenticated;
grant select, insert, delete on table public.salon_post_likes to authenticated;

drop policy if exists salon_post_likes_read_self on public.salon_post_likes;
create policy salon_post_likes_read_self on public.salon_post_likes
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists salon_post_likes_insert_self on public.salon_post_likes;
create policy salon_post_likes_insert_self on public.salon_post_likes
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.salon_posts p
      join public.salons s on s.id = p.salon_id
      where p.id = post_id and s.status = 'active'
    )
  );
drop policy if exists salon_post_likes_delete_self on public.salon_post_likes;
create policy salon_post_likes_delete_self on public.salon_post_likes
  for delete to authenticated using (user_id = (select auth.uid()));

create table if not exists public.salon_post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.salon_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists salon_post_comments_post_idx on public.salon_post_comments (post_id, created_at desc, id desc);
alter table public.salon_post_comments enable row level security;
revoke all on table public.salon_post_comments from public, anon, authenticated;
-- Expor apenas os campos públicos do comentário; user_id nunca fica consultável pela Data API.
grant select (id, post_id, body, created_at) on table public.salon_post_comments to anon, authenticated;
grant insert, delete on table public.salon_post_comments to authenticated;

drop policy if exists salon_post_comments_public_read on public.salon_post_comments;
create policy salon_post_comments_public_read on public.salon_post_comments
  for select to anon, authenticated using (
    exists (
      select 1 from public.salon_posts p
      join public.salons s on s.id = p.salon_id
      where p.id = post_id and s.status = 'active'
    )
  );
drop policy if exists salon_post_comments_insert_self on public.salon_post_comments;
create policy salon_post_comments_insert_self on public.salon_post_comments
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and char_length(btrim(body)) between 1 and 500
    and exists (
      select 1 from public.salon_posts p
      join public.salons s on s.id = p.salon_id
      where p.id = post_id and s.status = 'active'
    )
  );
drop policy if exists salon_post_comments_delete_owner_or_admin on public.salon_post_comments;
create policy salon_post_comments_delete_owner_or_admin on public.salon_post_comments
  for delete to authenticated using (
    user_id = (select auth.uid())
    or (select private.is_admin())
    or exists (
      select 1 from public.salon_posts p
      join public.salons s on s.id = p.salon_id
      where p.id = post_id and s.owner_id = (select auth.uid())
    )
  );

-- Uma única chamada por página para contagens e estado do utilizador.
-- Nunca expõe IDs de utilizadores nem o conteúdo de interacções privadas.
create or replace function public.get_public_salon_post_engagement(
  p_post_ids uuid[] default '{}'::uuid[],
  p_salon_ids uuid[] default '{}'::uuid[]
)
returns table (
  post_id uuid,
  salon_id uuid,
  like_count bigint,
  comment_count bigint,
  viewer_liked boolean,
  viewer_follows boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  with selected_posts as (
    select p.id as post_id, p.salon_id
    from public.salon_posts p
    join public.salons s on s.id = p.salon_id
    where p.id = any(coalesce(p_post_ids, '{}'::uuid[]))
      and s.status = 'active'
  ),
  selected_salons as (
    select null::uuid as post_id, s.id as salon_id
    from public.salons s
    where s.id = any(coalesce(p_salon_ids, '{}'::uuid[]))
      and s.status = 'active'
  ),
  targets as (
    select * from selected_posts
    union all
    select * from selected_salons
  )
  select
    t.post_id,
    t.salon_id,
    case when t.post_id is null then 0 else
      (select count(*) from public.salon_post_likes l where l.post_id = t.post_id)
    end::bigint,
    case when t.post_id is null then 0 else
      (select count(*) from public.salon_post_comments c where c.post_id = t.post_id)
    end::bigint,
    case when t.post_id is null or (select auth.uid()) is null then false else
      exists (select 1 from public.salon_post_likes l
        where l.post_id = t.post_id and l.user_id = (select auth.uid()))
    end,
    exists (select 1 from public.salon_follows f
      where f.salon_id = t.salon_id and f.user_id = (select auth.uid()))
  from targets t;
$$;
revoke all on function public.get_public_salon_post_engagement(uuid[], uuid[]) from public;
grant execute on function public.get_public_salon_post_engagement(uuid[], uuid[]) to anon, authenticated;
