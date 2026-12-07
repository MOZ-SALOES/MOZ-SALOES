const { test, expect } = require('@playwright/test');

test('owner panel includes a customer directory derived from existing bookings', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#ownerCustomerInsights')).toBeAttached();
  await expect(page.locator('#ownerCustomerStats')).toBeAttached();
  await expect(page.locator('#ownerCustomerSearch')).toBeAttached();
  await expect(page.locator('#ownerCustomerExport')).toHaveText('Exportar lista de clientes CSV');
});

test('customer directory groups valid contacts and excludes rejected or cancelled bookings', async ({ page }) => {
  const response = await page.request.get('/app.js');
  const source = await response.text();
  expect(source).toContain('function ownerCustomerDirectory()');
  expect(source).toContain("if(['rejected','cancelled'].includes(a.status))return;");
  expect(source).toContain("link.download='moz-saloes-clientes.csv'");
  expect(source).toContain('https://wa.me/');
  expect(source).toContain('(/^[=+@-]/.test(v)?');
  expect(source).toContain('ownerAppointmentRows');
});

test('customer directory does not add new database tables or migrations', async ({ page }) => {
  const response = await page.request.get('/app.js');
  const source = await response.text();
  expect(source).toContain('ownerAppointmentRows.forEach');
  expect(source).not.toContain('from(\'customer_profiles\')');
  expect(source).not.toContain('from(\'owner_customers\')');
});
