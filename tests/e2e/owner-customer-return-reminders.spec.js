const { test, expect } = require('@playwright/test');

test('owner customer directory prepares a free WhatsApp return reminder', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#ownerCustomerInsights')).toBeAttached();
  const response = await page.request.get('/app.js');
  const source = await response.text();
  expect(source).toContain('const reminder=\'Olá! Tudo bem? Gostaríamos de saber se pretende voltar a marcar \'+x.lastService');
  expect(source).toContain('encodeURIComponent(reminder)');
  expect(source).toContain('Preparar lembrete');
  expect(source).toContain('https://wa.me/');
});

test('return reminders use existing booking details and add no customer database', async ({ page }) => {
  const response = await page.request.get('/app.js');
  const source = await response.text();
  expect(source).toContain('function ownerCustomerDirectory()');
  expect(source).toContain('ownerAppointmentRows.forEach');
  expect(source).not.toContain('from(\'customer_profiles\')');
  expect(source).not.toContain('from(\'owner_customers\')');
});
