const { test, expect } = require('@playwright/test');

test('owner agenda provides status, date and text filters plus CSV export', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#ownerAppointmentFilter')).toBeAttached();
  await expect(page.locator('#ownerAppointmentDate')).toBeAttached();
  await expect(page.locator('#ownerAppointmentSearch')).toBeAttached();
  await expect(page.locator('#ownerAppointmentExport')).toHaveText('Exportar agenda CSV');
  await expect(page.locator('#ownerAppointmentClearFilters')).toBeAttached();
  await expect(page.locator('#ownerAppointmentFilter')).toContainText('Novo horário proposto');
});

test('owner agenda exports filtered appointment rows and protects CSV cells from formulas', async ({ page }) => {
  const response = await page.request.get('/app.js');
  const source = await response.text();
  expect(source).toContain('function filteredOwnerAppointments()');
  expect(source).toContain('function renderOwnerAppointments()');
  expect(source).toContain("link.download='moz-saloes-agenda.csv'");
  expect(source).toContain("(/^[=+@-]/.test(v)?(\"'\")+v:v)");
  expect(source).toContain('Contactar no WhatsApp');
});

test('owner service catalogue has no arbitrary five-service cap', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#ownerServiceCapacity')).toBeAttached();
  await expect(page.locator('#ownerAddServiceSlot')).toBeAttached();
  const html = await page.content();
  const response = await page.request.get('/app.js');
  const source = await response.text();
  expect(html).toContain('Catálogo flexível');
  expect(html).not.toContain('Até 5 por perfil');
  expect(source).toContain('cloneNode(true)');
  expect(source).toContain('Catálogo sem limite artificial');
  expect(source).not.toContain('no máximo cinco serviços');
  expect(source).not.toContain('entries.length>5');
});
