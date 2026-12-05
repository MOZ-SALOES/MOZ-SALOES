const { test, expect } = require('@playwright/test');

test('price calculator estimates service costs and a rounded reference price', async ({ page }) => {
  await page.goto('/calculadora-precos.html');
  await expect(page).toHaveTitle(/Calculadora de Preços/i);
  await page.locator('#service').fill('Tranças médias');
  await page.locator('#materials').fill('150');
  await page.locator('#hours').fill('3');
  await page.locator('#hourly').fill('100');
  await page.locator('#transport').fill('50');
  await page.locator('#other').fill('20');
  await page.locator('#margin').fill('20');
  await page.locator('#rounding').fill('10');
  await page.locator('#calculate').click();
  await expect(page.locator('#serviceName')).toHaveText('Tranças médias');
  await expect(page.locator('#costOut')).toContainText('520');
  await expect(page.locator('#price')).toContainText('630');
  await expect(page.locator('#profitOut')).toContainText('110');
});

test('price calculator rejects zero working time and negative values', async ({ page }) => {
  await page.goto('/calculadora-precos.html');
  await page.locator('#hours').fill('0');
  await page.locator('#calculate').click();
  await expect(page.locator('#status')).toContainText('superior a zero');
  await page.locator('#hours').fill('2');
  await page.locator('#materials').fill('-1');
  await page.locator('#calculate').click();
  await expect(page.locator('#status')).toContainText('iguais ou superiores a zero');
});

test('price calculator works on a narrow mobile viewport and supports print', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('/calculadora-precos.html');
  await expect(page.locator('#calculate')).toBeVisible();
  await expect(page.locator('#price')).toContainText('MT');
  await expect(page.locator('#print')).toBeVisible();
  await page.locator('#reset').click();
  await expect(page.locator('#serviceName')).toContainText('Preço de referência');
});

test('homepage links to the calculator and service worker pre-caches it', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('a[href="./calculadora-precos.html"]')).toHaveText('Calculadora de preços');
  const response = await page.request.get('/sw.js');
  expect(response.ok()).toBeTruthy();
  const worker = await response.text();
  expect(worker).toContain('moz-saloes-shell-v16');
  expect(worker).toContain('./calculadora-precos.html');
});
