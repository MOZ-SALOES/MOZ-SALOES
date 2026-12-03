const { test, expect } = require('@playwright/test');

test('urgent service finder applies service, province, district and budget filters', async ({ page }) => {
  await page.goto('/agora.html');
  await expect(page).toHaveTitle(/Preciso Agora/i);
  await page.getByRole('button', { name: 'Tranças' }).click();
  await page.locator('#province').selectOption('Maputo Cidade');
  await page.locator('#district').fill('Matola');
  await page.locator('#budget').fill('500');
  await page.locator('#home').check();
  await page.getByRole('button', { name: /Encontrar profissionais/ }).click();
  await expect(page).toHaveURL(/index\.html\?/);
  await expect(page).toHaveURL(/servico=Tran%C3%A7as/);
  await expect(page).toHaveURL(/provincia=Maputo\+Cidade/);
  await expect(page).toHaveURL(/bairro=Matola/);
  await expect(page).toHaveURL(/orcamento=500/);
  await expect(page).toHaveURL(/modo=home/);
});

test('urgent finder does not claim live availability', async ({ page }) => {
  await page.goto('/agora.html');
  await expect(page.locator('body')).toContainText('ainda não confirma disponibilidade em tempo real');
});
