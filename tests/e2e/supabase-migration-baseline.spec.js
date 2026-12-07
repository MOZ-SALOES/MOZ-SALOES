import { test, expect } from '@playwright/test';

const historicalVersions = [
  '20261122141630_add_independent_beauty_providers.sql',
  '20261123164401_add_optional_owner_profile_settings.sql',
  '20261124040110_admin_notifications_and_registration_triggers.sql',
  '20261124093624_private_owner_workspace_directory_access.sql',
  '20261124095621_promote_salon_accounts_to_owner.sql',
];

test('five unrecovered historical migration placeholders contain no executable SQL', async ({ page }) => {
  for (const file of historicalVersions) {
    const response = await page.request.get('/supabase/migrations/' + file);
    expect(response.ok(), file).toBeTruthy();
    const sql = await response.text();
    const executable = sql.replace(/\/\*[\s\S]*?\*\//g, '').replace(/--.*$/gm, '').trim();
    expect(executable, file).toBe('');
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


test('production migration workflow refuses to apply placeholders without the full baseline', async () => {
  const { readFile } = await import('node:fs/promises');
  const workflow = await readFile('.github/workflows/supabase-migrations.yml', 'utf8');
  const requiredBaseline = [
    '20261122141630',
    '20261123164401',
    '20261124040110',
    '20261124093624',
    '20261124095621',
    '20261128092929',
  ];
  const baselineStart = workflow.indexOf('name: Verify historical baseline is already applied to production');
  const applyStart = workflow.indexOf('run: supabase db push');
  expect(baselineStart).toBeGreaterThan(-1);
  expect(applyStart).toBeGreaterThan(baselineStart);
  const baselineStep = workflow.slice(baselineStart, applyStart);
  for (const version of requiredBaseline) expect(baselineStep).toContain(version);
  expect(baselineStep).toContain('Refusing to run no-op recovery placeholders');
  expect(workflow).toContain("steps.baseline.outputs.ready == 'true'");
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
