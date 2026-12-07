import { test, expect } from '@playwright/test';

const historicalVersions = [
  { file: '20261122141630_add_independent_beauty_providers.sql', expected: ['provider_type', 'salons_provider_type_check', 'service_mode'], sha256: '25e30f76212868d5bbb2d1a6a52522a580a1c9bf6f4f079387a8780a11067082' },
  { file: '20261123164401_add_optional_owner_profile_settings.sql', expected: ['experience_years', 'specialties', 'certificates', 'languages'], sha256: 'b3a12914d6bd1e04c2ab34019be506152ccd9a0400a8c5e3b396efeb3406ccc6' },
  { file: '20261124040110_admin_notifications_and_registration_triggers.sql', expected: ['create table if not exists public.admin_notifications', 'private.create_admin_notification()', 'notify_admin_new_profile', 'notify_admin_new_salon', 'notify_admin_new_service'], sha256: '9d9076c06bc4ddd460c926f8fbedabc029ad44ca634ced72a7cb00f5419391bd' },
  { file: '20261124093624_private_owner_workspace_directory_access.sql', expected: ['salons_public_read_active', 'salons_owner_read_self', 'services_public_read_active', 'salon_images_public_read', 'hours_public_read'], sha256: '2e6e7720210d2a8896c69a43e909b7a4b390763ee2f9843a6dc734504fd95ea0' },
  { file: '20261124095621_promote_salon_accounts_to_owner.sql', expected: ['private.mark_profile_as_owner_after_salon_insert()', 'salons_mark_owner_profile'], sha256: '3cbe51d3243bd5cbaef6adf51340847c0b78d87d8798a33921d04563b6cadb52' },
  { file: '20261128092929_create_secure_push_subscriptions.sql', expected: ['create table if not exists public.push_subscriptions', 'push_subscriptions_endpoint_unique', 'push_subscriptions_select_own'], sha256: '2fd681ce5759016742d7b4911f16bea899bdb82a57310516c002e490a70b27de' },
  { file: '20261127183742_admin_appointment_notifications.sql', expected: ['create or replace function private.notify_appointment_participants()', 'appointment_new', 'admin_notifications'], sha256: 'd3936697ba2d0c039f9137d1c2ac7f69f153648ec316aabf12c813e53f90ec22' },
  { file: '20261127183810_extend_admin_notification_types.sql', expected: ['alter table public.admin_notifications', 'appointment_accepted', 'appointment_rejected'], sha256: '84ab61cfbe3bf851c76d5a443b4a92591c8c4108fff28578e16cd0a77fa90413' },
];

test('all eight historical migrations match the exact SQL recovered from production history', async ({ page }) => {
  const { createHash } = await import('node:crypto');
  for (const migration of historicalVersions) {
    const response = await page.request.get('/supabase/migrations/' + migration.file);
    expect(response.ok(), migration.file).toBeTruthy();
    const sql = await response.text();
    expect(sql, migration.file).not.toContain('RECUPERACAO DOCUMENTAL');
    expect(sql.trim(), migration.file).not.toBe('');
    for (const fragment of migration.expected) expect(sql, migration.file).toContain(fragment);
    const actualHash = createHash('sha256').update(sql, 'utf8').digest('hex');
    expect(actualHash, migration.file).toBe(migration.sha256);
  }
});


test('recovered secure push migration contains the original subscription schema and server-only writes', async ({ page }) => {
  const response = await page.request.get('/supabase/migrations/20261128092929_create_secure_push_subscriptions.sql');
  expect(response.ok()).toBeTruthy();
  const sql = await response.text();
  expect(sql).toContain('create table if not exists public.push_subscriptions');
  expect(sql).toContain('constraint push_subscriptions_endpoint_unique unique (endpoint)');
  expect(sql).toContain('create policy push_subscriptions_select_own');
  expect(sql).toContain('revoke insert, update, delete on table public.push_subscriptions from authenticated');
});

test('salon promotion policies bind services to the same active salon', async ({ page }) => {
  const response = await page.request.get('/supabase/migrations/20261206112152_owner_managed_salon_promotions_validation.sql');
  expect(response.ok()).toBeTruthy();
  const sql = await response.text();
  expect(sql).toContain('alter table public.promotions enable row level security');
  expect(sql).toContain('sv.salon_id = promotions.salon_id');
  expect(sql).toContain("s.status = 'active'");
  expect(sql).toContain('max_redemptions >= redemption_count');
  expect(sql).not.toContain("event_type in ('view','interest','whatsapp','booking')");
});

test('promotion redemption RPC is not executable by anonymous visitors', async ({ page }) => {
  const response = await page.request.get('/supabase/migrations/20261206112314_revoke_anon_promotion_redemption.sql');
  expect(response.ok()).toBeTruthy();
  const sql = await response.text();
  expect(sql).toContain('from public, anon');
  expect(sql).toContain('to authenticated');
  const privilegeFix = await page.request.get('/supabase/migrations/20261206170624_revoke_anon_promotion_table_writes.sql');
  expect(privilegeFix.ok()).toBeTruthy();
  const privilegeSql = await privilegeFix.text();
  expect(privilegeSql).toContain('revoke all on table public.promotions from public, anon');
  expect(privilegeSql).toContain('grant select on table public.promotions to anon, authenticated');
});

test('Web Push obtains only the public VAPID key from the authenticated server', async ({ page }) => {
  const client = await (await page.request.get('/push-notifications.js')).text();
  expect(client).toContain("action:'get-config'");
  expect(client).toContain('vapidPublicKey');
  expect(client).not.toContain('window.MOZ_PUSH_VAPID_PUBLIC_KEY');
  const endpoint = await (await page.request.get('/supabase/functions/manage-push-subscription/index.ts')).text();
  expect(endpoint).toContain('action === "get-config"');
  expect(endpoint).toContain('Deno.env.get("MOZ_VAPID_PUBLIC_KEY")');
  expect(endpoint).toContain('return json(200, { vapidPublicKey });');
  expect(endpoint).not.toContain('MOZ_VAPID_PRIVATE_KEY');
});


test('production migration workflow can apply restored historical SQL on a fresh database', async () => {
  const { readFile } = await import('node:fs/promises');
  const workflow = await readFile('.github/workflows/supabase-migrations.yml', 'utf8');
  expect(workflow).toContain('Verify all historical migration sources are present');
  expect(workflow).toContain('supabase db push --db-url="$SUPABASE_DB_URL" --include-all --yes');
  expect(workflow).not.toContain('Verify historical baseline is already applied to production');
  expect(workflow).not.toContain('steps.baseline.outputs.ready');
  expect(workflow).not.toContain('no-op recovery placeholders');
});

test('public VAPID configuration never embeds a key or private material', async () => {
  const { readFile } = await import('node:fs/promises');
  const config = await readFile('push-config.js', 'utf8');
  expect(config).toContain('obtida em tempo de execução');
  expect(config).toContain('action: get-config');
  expect(config).toContain("window.MOZ_PUSH_VAPID_PUBLIC_KEY = ''");
  expect(config).not.toMatch(/BEGIN (EC )?PRIVATE KEY|MOZ_VAPID_PRIVATE_KEY|[A-Za-z0-9_-]{80,}/);
});


test('all six production migrations are present and versioned in order', async ({ page }) => {
  const files = [
    '20261206075616_booking_counterproposals_and_push_notifications.sql',
    '20261206105738_harden_appointments_customer_insert_scope.sql',
    '20261206112152_owner_managed_salon_promotions_validation.sql',
    '20261206112314_revoke_anon_promotion_redemption.sql',
    '20261206170624_revoke_anon_promotion_table_writes.sql',
    '20261206190643_restrict_sensitive_table_privileges.sql',
  ];
  for (const file of files) {
    const response = await page.request.get('/supabase/migrations/' + file);
    expect(response.ok(), file).toBeTruthy();
    expect((await response.text()).trim(), file).not.toBe('');
  }
});

test('production migration workflow fails instead of silently skipping without credentials', async () => {
  const { readFile } = await import('node:fs/promises');
  const workflow = await readFile('.github/workflows/supabase-migrations.yml', 'utf8');
  expect(workflow).toContain('SUPABASE_DB_URL is required');
  expect(workflow).toContain('Production migrations were not attempted');
  expect(workflow).toContain('exit 1');
});


test('sensitive booking and push tables do not grant administrative table privileges', async ({ page }) => {
  const response = await page.request.get('/supabase/migrations/20261206190643_restrict_sensitive_table_privileges.sql');
  expect(response.ok()).toBeTruthy();
  const sql = await response.text();
  expect(sql).toContain('revoke all privileges on table public.appointments from public, anon, authenticated');
  expect(sql).toContain('grant select, insert on table public.appointments to authenticated');
  expect(sql).toContain('revoke all privileges on table public.push_subscriptions from public, anon, authenticated');
  expect(sql).toContain('grant select on table public.push_subscriptions to authenticated');
  expect(sql).toContain('revoke truncate, references, trigger on table public.promotions from public, anon, authenticated');
});


test('production migration deployment includes older pending versions when newer remote migrations already exist', async () => {
  const { readFile } = await import('node:fs/promises');
  const workflow = await readFile('.github/workflows/supabase-migrations.yml', 'utf8');
  expect(workflow).toContain('supabase db push --db-url="$SUPABASE_DB_URL" --include-all --yes');
});


test('RLS consolidation migration removes overlapping admin policies and indexes promotion service foreign key', async ({ page }) => {
  const response = await page.request.get('/supabase/migrations/20261207060847_consolidate_permissive_rls_policies_and_index_promotion_service.sql');
  expect(response.ok()).toBeTruthy();
  const sql = await response.text();
  for (const policy of ['categories_admin_manage','payments_admin_manage','promotions_admin_manage','reports_admin_manage','reviews_admin_manage','plans_admin_manage','subscriptions_admin_manage']) {
    expect(sql).toContain('drop policy if exists ' + policy);
  }
  expect(sql).toContain('create policy promotions_combined_read');
  expect(sql).toContain('create index if not exists promotions_service_id_idx');
  expect(sql).toContain('private.is_admin()');
});


test('push webhook secret is stored in Vault and never embedded in trigger definitions', async ({ page }) => {
  const migration = await (await page.request.get('/supabase/migrations/20261207061317_move_push_webhook_secret_to_vault.sql')).text();
  expect(migration).toContain('vault.create_secret');
  expect(migration).toContain('vault.decrypted_secrets');
  expect(migration).toContain('create or replace function public.verify_moz_push_webhook_secret');
  expect(migration).toContain('drop trigger if exists moz_push_user_notifications');
  expect(migration).toContain('drop trigger if exists moz_push_admin_notifications');
  const fn = await (await page.request.get('/supabase/functions/send-notification-push/index.ts')).text();
  expect(fn).toContain('verify_moz_push_webhook_secret');
  expect(fn).not.toContain('MOZ_PUSH_WEBHOOK_SECRET');
  expect(fn).not.toContain('constantTimeEqual');
});


test('push sign-out cleanup binds after the main Supabase client is initialized', async ({ page }) => {
  const source = await (await page.request.get('/push-notifications.js')).text();
  expect(source).toContain('function bindAuthCleanup()');
  expect(source).toContain("window.addEventListener('load',bindAuthCleanup,{once:true})");
});


test('deployment preflight covers every later production migration source', async ({ page }) => {
  const { readFile } = await import('node:fs/promises');
  const workflow = await readFile('.github/workflows/supabase-migrations.yml', 'utf8');
  const versions = [
    '20261206075616','20261206105738','20261206112152','20261206112314',
    '20261206115001','20261206115007','20261206115012','20261206115017',
    '20261206115023','20261206170624','20261206190643','20261207060847',
    '20261207061317','20261207064500',
  ];
  for (const version of versions) {
    expect(workflow).toContain(version);
  }
});


test('fresh-install CI resets a clean local Supabase database and applies all migrations', async () => {
  const { readFile } = await import('node:fs/promises');
  const workflow = await readFile('.github/workflows/supabase-fresh-install.yml', 'utf8');
  expect(workflow).toContain('supabase db start');
  expect(workflow).toContain('mv supabase/migrations /tmp/moz-saloes-migrations');
  expect(workflow).toContain('Restore migration files for explicit ordered application');
  expect(workflow).toContain('bash scripts/ci/apply-migrations-clean.sh');
  expect(workflow).toContain('supabase stop --no-backup');
  const script = await readFile('scripts/ci/apply-migrations-clean.sh', 'utf8');
  expect(script).toContain('20261121170000_seed_real_maputo_salons_pending.sql');
  expect(script).toContain('CI administrator');
  expect(script).toContain('to_regprocedure');
});


test('the original appointment index migration is archived and defers indexes until the table exists', async ({ page }) => {
  const { createHash } = await import('node:crypto');
  const archived = await (await page.request.get('/supabase/recovery/20261127182024_original_add_query_performance_indexes.sql')).text();
  expect(createHash('sha256').update(archived, 'utf8').digest('hex')).toBe('2d8d4874ea03d8017a3433439025f2b13828d20b7196275349ea2a813eccc05d');
  const adapted = await (await page.request.get('/supabase/migrations/20261127182024_add_query_performance_indexes.sql')).text();
  expect(adapted).toContain("to_regclass('public.appointments')");
  const later = await (await page.request.get('/supabase/migrations/20261207064500_add_appointments_query_indexes_after_table_creation.sql')).text();
  expect(later).toContain('appointments_service_id_idx');
  expect(later).toContain('appointments_salon_pending_date_idx');
});


test('persistent notification migration preserves its original SQL and defers appointment trigger safely', async ({ page }) => {
  const { createHash } = await import('node:crypto');
  const archived = await (await page.request.get('/supabase/recovery/20261127182951_original_persistent_user_notifications.sql')).text();
  expect(createHash('sha256').update(archived, 'utf8').digest('hex')).toBe('07257d94dd9837e7e5f7c27d6d1e471f58b7c2fc676f68c0fca54f841231a39f');
  const adapted = await (await page.request.get('/supabase/migrations/20261127182951_persistent_user_notifications.sql')).text();
  expect(adapted).toContain("to_regclass('public.appointments')");
  expect(adapted).toContain('notify_appointment_participants');
});


test('admin notification permission action also registers the device for Push delivery', async ({ page }) => {
  const source = await (await page.request.get('/admin.js')).text();
  expect(source).toContain('window.MOZPushNotifications.enable()');
  expect(source).toContain("permission!=='granted'");
  expect(source).toContain('Notificações Push activadas neste dispositivo.');
});
