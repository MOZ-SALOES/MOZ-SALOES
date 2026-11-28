-- Allow authenticated users to mark only their own notification rows as read.
-- RLS policies continue to enforce recipient ownership and administrator role.
-- Column-level grants prevent clients from editing notification content or ownership.

GRANT UPDATE (read_at) ON TABLE public.user_notifications TO authenticated;
GRANT UPDATE (read_at) ON TABLE public.admin_notifications TO authenticated;
