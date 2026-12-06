import { test, expect } from '@playwright/test';

const historicalVersions = [
  '20261122141630_add_independent_beauty_providers.sql',
  '20261123164401_add_optional_owner_profile_settings.sql',
  '20261124040110_admin_notifications_and_registration_triggers.sql',
  '20261124093624_private_owner_workspace_directory_access.sql',
  '20261124095621_promote_salon_accounts_to_owner.sql',
];

test('historical migration recovery placeholders contain no executable SQL', async ({ page }) => {
  for (const file of historicalVersions) {
    const response = await page.request.get('/supabase/migrations/' + file);
    expect(response.ok(), file).toBeTruthy();
    const sql = await response.text();
    const executable = sql.replace(/\/\*[\s\S]*?\*\//g, '').replace(/--.*$/gm, '').trim();
    expect(executable, file).toBe('');
  }
});

test('salon promotion policies bind services to the same active salon', async ({ page }) => {
  const response = await page.request.get('/supabase/migrations/20261205120000_owner_managed_salon_promotions.sql');
  expect(response.ok()).toBeTruthy();
  const sql = await response.text();
  expect(sql).toContain('alter table public.promotions enable row level security');
  expect(sql).toContain('sv.salon_id = promotions.salon_id');
  expect(sql).toContain("s.status = 'active'");
  expect(sql).toContain('max_redemptions >= redemption_count');
  expect(sql).not.toContain("event_type in ('view','interest','whatsapp','booking')");
});

test('production migration workflow verifies remote historical baseline before db push', async ({ page }) => {
  const response = await page.request.get('/.github/workflows/supabase-migrations.yml');
  expect(response.ok()).toBeTruthy();
  const workflow = await response.text();
  expect(workflow).toContain('select version from supabase_migrations.schema_migrations');
  expect(workflow).toContain('Refusing to run no-op recovery placeholders');
  expect(workflow).toContain('steps.baseline.outputs.ready == \'true\'');
});
