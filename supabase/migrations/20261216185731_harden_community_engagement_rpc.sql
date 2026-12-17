-- Keep the exposed RPC invoker-secured; privileged aggregation lives in the unexposed private schema.
create index if not exists salon_post_likes_user_idx on public.salon_post_likes (user_id, post_id);
create index if not exists salon_post_comments_user_idx on public.salon_post_comments (user_id, post_id);
create or replace function private.get_public_salon_post_engagement_impl(
  p_post_ids uuid[] default '{}'::uuid[], p_salon_ids uuid[] default '{}'::uuid[]
)
returns table (post_id uuid, salon_id uuid, like_count bigint, comment_count bigint, viewer_liked boolean, viewer_follows boolean)
language sql stable security definer set search_path = ''
as $$
  with selected_posts as (
    select p.id as post_id, p.salon_id from public.salon_posts p join public.salons s on s.id = p.salon_id
    where cardinality(coalesce(p_post_ids, '{}'::uuid[])) <= 60
      and p.id = any(coalesce(p_post_ids, '{}'::uuid[])) and s.status = 'active'
  ), selected_salons as (
    select null::uuid as post_id, s.id as salon_id from public.salons s
    where cardinality(coalesce(p_salon_ids, '{}'::uuid[])) <= 60
      and s.id = any(coalesce(p_salon_ids, '{}'::uuid[])) and s.status = 'active'
  ), targets as (select * from selected_posts union all select * from selected_salons)
  select t.post_id, t.salon_id,
    case when t.post_id is null then 0 else (select count(*) from public.salon_post_likes l where l.post_id = t.post_id) end::bigint,
    case when t.post_id is null then 0 else (select count(*) from public.salon_post_comments c where c.post_id = t.post_id) end::bigint,
    case when t.post_id is null or (select auth.uid()) is null then false else exists (
      select 1 from public.salon_post_likes l where l.post_id = t.post_id and l.user_id = (select auth.uid())
    ) end,
    exists (select 1 from public.salon_follows f where f.salon_id = t.salon_id and f.user_id = (select auth.uid()))
  from targets t;
$$;
revoke all on function private.get_public_salon_post_engagement_impl(uuid[], uuid[]) from public;
grant execute on function private.get_public_salon_post_engagement_impl(uuid[], uuid[]) to anon, authenticated;
create or replace function public.get_public_salon_post_engagement(
  p_post_ids uuid[] default '{}'::uuid[], p_salon_ids uuid[] default '{}'::uuid[]
)
returns table (post_id uuid, salon_id uuid, like_count bigint, comment_count bigint, viewer_liked boolean, viewer_follows boolean)
language sql stable security invoker set search_path = ''
as $$ select * from private.get_public_salon_post_engagement_impl(p_post_ids, p_salon_ids); $$;
revoke all on function public.get_public_salon_post_engagement(uuid[], uuid[]) from public;
grant execute on function public.get_public_salon_post_engagement(uuid[], uuid[]) to anon, authenticated;
