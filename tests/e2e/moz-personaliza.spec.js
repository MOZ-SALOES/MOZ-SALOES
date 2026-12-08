const { test, expect } = require('@playwright/test');

test('MOZ PERSONALIZA exposes salon identity and private dashboard preferences', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#ownerSettingsHub')).toBeAttached();
  await expect(page.locator('#ownerBrandForm')).toBeAttached();
  await expect(page.locator('#ownerBrandSalon')).toBeAttached();
  await expect(page.locator('#ownerBrandPrimary')).toHaveAttribute('type', 'color');
  await expect(page.locator('#ownerBrandSecondary')).toHaveAttribute('type', 'color');
  await expect(page.locator('#ownerBrandStyle')).toContainText('Minimalista');
  await expect(page.locator('#ownerBrandLayout')).toContainText('Destaque visual');
  await expect(page.locator('#ownerPanelPrefsForm')).toBeAttached();
  await expect(page.locator('#ownerPanelTheme')).toContainText('Escuro');
  await expect(page.locator('#ownerShowInsights')).toBeChecked();
  await expect(page.locator('[name="ownerFavoriteShortcut"]')).toHaveCount(7);
});

test('public salon cards apply validated owner-selected brand tokens', async ({ page }) => {
  const response = await page.request.get('/app.js');
  const source = await response.text();
  expect(source).toContain('function salonBrandStyle(s)');
  expect(source).toContain('brand_primary');
  expect(source).toContain('async function saveOwnerBrand');
  const htmlResponse = await page.request.get('/');
  const html = await htmlResponse.text();
  expect(html).toContain('salon-layout-editorial');
  expect(html).toContain('salon-brand-bold');
  const generator = await page.request.get('/scripts/generate-salon-pages.mjs');
  const generatorSource = await generator.text();
  expect(generatorSource).toContain('const brandPrimary = brandHex(salon.brand_primary');
  expect(generatorSource).toContain('salon-brand-\' + brandStyle');
  expect(generatorSource).toContain('const withBrand = withSocial');
});

test('owner dashboard preferences are account-scoped and use existing authentication', async ({ page }) => {
  const response = await page.request.get('/app.js');
  const source = await response.text();
  expect(source).toContain('moz_saloes_panel');
  expect(source).toContain('auth.updateUser({data:metadata})');
  expect(source).toContain("eq('owner_id',ownerSession.user.id)");
  const htmlResponse = await page.request.get('/');
  const html = await htmlResponse.text();
  expect(html).toContain('data-owner-customizable');
  expect(source).not.toContain('openai.com');
  const migration = await page.request.get('/supabase/migrations/20261208153000_add_salon_brand_identity.sql');
  expect(migration.ok()).toBeTruthy();
  const sql = await migration.text();
  expect(sql).toContain('salons_brand_primary_hex_check');
  expect(sql).toContain('salons_brand_style_check');
});
