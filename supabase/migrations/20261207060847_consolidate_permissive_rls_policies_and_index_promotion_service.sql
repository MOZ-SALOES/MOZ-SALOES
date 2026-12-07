-- Consolidate overlapping permissive RLS policies without changing access intent.
-- Admin SELECT remains covered by the existing public/owner read policies.
-- Admin writes are split by command so they no longer overlap ordinary read/insert policies.

create index if not exists promotions_service_id_idx
  on public.promotions (service_id)
  where service_id is not null;

-- Categories: public/active/admin reads stay in one policy; admin writes remain explicit.
drop policy if exists categories_admin_manage on public.categories;
create policy categories_admin_insert on public.categories
  for insert to authenticated with check ((select private.is_admin()));
create policy categories_admin_update on public.categories
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy categories_admin_delete on public.categories
  for delete to authenticated using ((select private.is_admin()));

-- Payments: owner/payer/admin reads stay in the existing read policy; admin writes remain explicit.
drop policy if exists payments_admin_manage on public.payments;
create policy payments_admin_insert on public.payments
  for insert to authenticated with check ((select private.is_admin()));
create policy payments_admin_update on public.payments
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy payments_admin_delete on public.payments
  for delete to authenticated using ((select private.is_admin()));

-- Promotions: merge owner/admin and active-public reads into one SELECT policy.
drop policy if exists promotions_admin_manage on public.promotions;
drop policy if exists promotions_owner_read on public.promotions;
drop policy if exists promotions_public_read_active on public.promotions;
create policy promotions_combined_read on public.promotions
  for select to anon, authenticated
  using (
    owner_id = (select auth.uid())
    or (select private.is_admin())
    or (
      active = true
      and (starts_at is null or starts_at <= now())
      and (ends_at is null or ends_at > now())
      and (max_redemptions is null or redemption_count < max_redemptions)
      and (
        salon_id is null
        or exists (
          select 1 from public.salons s
          where s.id = promotions.salon_id and s.status = 'active'
        )
      )
    )
  );

-- Owners retain all previous insert constraints; admins retain previous ALL-policy write access.
drop policy if exists promotions_owner_insert on public.promotions;
create policy promotions_owner_insert on public.promotions
  for insert to authenticated
  with check (
    (select private.is_admin())
    or (
      owner_id = (select auth.uid())
      and funded_by = 'salon'
      and redemption_count = 0
      and salon_id is not null
      and exists (
        select 1 from public.salons s
        where s.id = promotions.salon_id
          and s.owner_id = (select auth.uid())
          and s.status = 'active'
      )
      and (
        service_id is null
        or exists (
          select 1 from public.services sv
          where sv.id = promotions.service_id
            and sv.salon_id = promotions.salon_id
            and sv.active = true
        )
      )
    )
  );

-- Existing owner update/delete policies already include administrator access.

-- Reports: merge admin insert into validated public report insert; retain admin read/update/delete.
drop policy if exists reports_admin_manage on public.reports;
drop policy if exists reports_public_insert on public.reports;
create policy reports_public_insert on public.reports
  for insert to anon, authenticated
  with check (
    (select private.is_admin())
    or (
      (salon_id is null or exists (select 1 from public.salons s where s.id = reports.salon_id))
      and (
        (auth.uid() is null and reporter_id is null)
        or (auth.uid() is not null and reporter_id = (select auth.uid()))
      )
      and char_length(btrim(reason)) >= 3
      and char_length(btrim(reason)) <= 120
      and (details is null or char_length(details) <= 2000)
      and status = 'open'
    )
  );
create policy reports_admin_select on public.reports
  for select to authenticated using ((select private.is_admin()));
create policy reports_admin_update on public.reports
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy reports_admin_delete on public.reports
  for delete to authenticated using ((select private.is_admin()));

-- Reviews: merge admin insert into customer insert; retain explicit admin read/update/delete.
drop policy if exists reviews_admin_manage on public.reviews;
drop policy if exists reviews_customer_insert on public.reviews;
create policy reviews_customer_insert on public.reviews
  for insert to authenticated
  with check (
    (select private.is_admin())
    or (
      customer_id = (select auth.uid())
      and status = 'pending'
      and exists (
        select 1 from public.salons s
        where s.id = reviews.salon_id and s.status = 'active'
      )
    )
  );
create policy reviews_admin_select on public.reviews
  for select to authenticated using ((select private.is_admin()));
create policy reviews_admin_update on public.reviews
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy reviews_admin_delete on public.reviews
  for delete to authenticated using ((select private.is_admin()));

-- Subscription plans: active/admin reads stay in the existing public read policy; admin writes split by command.
drop policy if exists plans_admin_manage on public.subscription_plans;
create policy plans_admin_insert on public.subscription_plans
  for insert to authenticated with check ((select private.is_admin()));
create policy plans_admin_update on public.subscription_plans
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy plans_admin_delete on public.subscription_plans
  for delete to authenticated using ((select private.is_admin()));

-- Subscriptions: owner/admin reads stay in the existing owner read policy; admin writes split by command.
drop policy if exists subscriptions_admin_manage on public.subscriptions;
create policy subscriptions_admin_insert on public.subscriptions
  for insert to authenticated with check ((select private.is_admin()));
create policy subscriptions_admin_update on public.subscriptions
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy subscriptions_admin_delete on public.subscriptions
  for delete to authenticated using ((select private.is_admin()));
