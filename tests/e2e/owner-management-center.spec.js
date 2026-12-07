const { test, expect } = require('@playwright/test');

test('owner dashboard includes the management center and its navigation shortcuts', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#ownerManagementCenter')).toBeAttached();
  await expect(page.locator('#ownerManagementMetrics')).toBeAttached();
  await expect(page.locator('#ownerInsightsRange')).toHaveValue('30');
  await expect(page.locator('[data-owner-shortcut="agenda"]')).toHaveText('Agenda e pedidos');
  await expect(page.locator('[data-owner-shortcut="clients"]')).toHaveText('Relação com clientes');
  await expect(page.locator('[data-owner-shortcut="services"]')).toHaveText('Serviços e preços');
});

test('management insights are derived from existing owner appointment rows', async ({ page }) => {
  const response = await page.request.get('/app.js');
  const source = await response.text();
  expect(source).toContain('function renderOwnerBusinessCenter()');
  expect(source).toContain('ownerAppointmentRows.filter');
  expect(source).toContain("!['rejected','cancelled'].includes(a.status)");
  expect(source).toContain('ownerCustomerDirectory()');
  expect(source).toContain('ownerTopServices');
  expect(source).toContain('ownerPeakHours');
  expect(source).toContain('ownerPeakDays');
});

test('management center uses no paid integration or new database table', async ({ page }) => {
  const response = await page.request.get('/app.js');
  const source = await response.text();
  expect(source).toContain("const range=$('ownerInsightsRange')?.value||'30'");
  expect(source).not.toContain('from(\'owner_inventory\')');
  expect(source).not.toContain('from(\'owner_staff\')');
  expect(source).not.toContain('openai.com');
});
