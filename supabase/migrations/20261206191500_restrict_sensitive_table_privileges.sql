-- RLS does not protect TRUNCATE, REFERENCES or TRIGGER privileges.
-- Keep only the API permissions required by the booking and Web Push flows.

revoke all privileges on table public.appointments from public, anon, authenticated;
grant select, insert on table public.appointments to authenticated;
grant update (
  status,
  owner_response,
  appointment_date,
  appointment_time,
  proposed_appointment_date,
  proposed_appointment_time
) on table public.appointments to authenticated;

-- Subscription writes remain server-only through manage-push-subscription.
revoke all privileges on table public.push_subscriptions from public, anon, authenticated;
grant select on table public.push_subscriptions to authenticated;

-- Owners may manage their own promotions through RLS and column grants,
-- but API roles must never receive administrative table privileges.
revoke truncate, references, trigger on table public.promotions from public, anon, authenticated;
