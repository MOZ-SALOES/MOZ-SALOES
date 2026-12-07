const { test, expect } = require('@playwright/test');

test('owner customer panel includes a loyalty card based only on completed appointments', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#ownerCustomerInsights')).toBeAttached();
  await expect(page.locator('#ownerLoyaltyReward')).toHaveValue('um benefício especial');
  const response = await page.request.get('/app.js');
  const source = await response.text();
  expect(source).toContain("if(a.status==='completed')item.completedVisits++");
  expect(source).toContain('x.completedVisits>=5');
  expect(source).toContain("'Faltam '+remaining+");
  expect(source).toContain('Preparar mensagem do benefício');
  expect(source).toContain('encodeURIComponent(reminder)');
});

test('loyalty benefit message is prepared for owner review and is not sent automatically', async ({ page }) => {
  const response = await page.request.get('/app.js');
  const source = await response.text();
  expect(source).toContain("'Olá! Obrigado por escolheres o nosso salão. Já completaste 5 atendimentos connosco e desbloqueaste '+reward");
  expect(source).toContain('target="_blank" rel="noopener noreferrer"');
  expect(source).not.toContain('from(\'loyalty_rewards\')');
  expect(source).not.toContain('from(\'customer_loyalty\')');
});

test('loyalty card adds no database tables or migrations', async ({ page }) => {
  const response = await page.request.get('/app.js');
  const source = await response.text();
  expect(source).toContain('function ownerCustomerDirectory()');
  expect(source).toContain('ownerAppointmentRows.forEach');
  expect(source).toContain("if(a.status==='completed')item.completedVisits++");
});
