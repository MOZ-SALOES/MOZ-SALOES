const { test, expect } = require('@playwright/test');

test('service pricing calculator estimates materials, labour and overhead', async ({ page }) => {
  await page.goto('/gestao-salao.html');
  await expect(page.locator('#servicePriceTitle')).toBeVisible();
  await expect(page.locator('#servicePriceResult')).toContainText('Preço sugerido: 378 MT');
  await expect(page.locator('#servicePriceResult')).toContainText('Custo estimado: 270 MT');
  await page.locator('#serviceMaterials').fill('100');
  await expect(page.locator('#servicePriceResult')).toContainText('Preço sugerido: 406 MT');
  await expect(page.locator('#servicePriceResult')).toContainText('Custo estimado: 290 MT');
});

test('service pricing calculator warns when current price is below estimated cost', async ({ page }) => {
  await page.goto('/gestao-salao.html');
  await page.locator('#serviceCurrentPrice').fill('200');
  await expect(page.locator('#servicePriceResult')).toContainText('O preço actual está abaixo do custo estimado.');
});

test('service pricing calculator rejects zero duration and excessive markup', async ({ page }) => {
  await page.goto('/gestao-salao.html');
  await page.locator('#serviceMinutes').fill('0');
  await expect(page.locator('#servicePriceResult')).toHaveText('Indica uma duração superior a zero minutos.');
  await page.locator('#serviceMinutes').fill('60');
  await page.locator('#serviceMargin').fill('501');
  await expect(page.locator('#servicePriceResult')).toHaveText('A margem deve estar entre 0% e 500%.');
});
