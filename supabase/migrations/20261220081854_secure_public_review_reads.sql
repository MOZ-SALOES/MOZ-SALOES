-- Public clients may read published review content, but must never receive customer account UUIDs.
-- RLS remains responsible for limiting anonymous reads to status = 'published'.
begin;
revoke select on table public.reviews from anon;
grant select (id, salon_id, rating, comment, status, created_at)
  on table public.reviews to anon;
commit;
