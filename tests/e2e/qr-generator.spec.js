const { test, expect } = require('@playwright/test');

test('QR generator creates a scannable preview locally and enables PNG export', async ({ page }) => {
  await page.goto('/gerador-qr.html');
  await expect(page).toHaveTitle(/Gerador de QR Code/i);
  await page.locator('#content').fill('https://moz-saloes.github.io/MOZ-SALOES/');
  await page.locator('#generate').click();
  await expect(page.locator('#preview img')).toBeVisible();
  await expect(page.locator('#download')).toBeEnabled();
  await expect(page.locator('#print')).toBeEnabled();
  await expect(page.locator('#status')).toContainText('gerado neste dispositivo');
});

test('QR generator requires content and handles text payloads', async ({ page }) => {
  await page.goto('/gerador-qr.html');
  await page.locator('#generate').click();
  await expect(page.locator('#status')).toContainText('Escreve ou cola');
  await page.locator('#content').fill('MOZ SALÕES — contacto e catálogo');
  await page.locator('#level').selectOption('H');
  await page.locator('#generate').click();
  await expect(page.locator('#preview img')).toBeVisible();
});

test('QR generator and its open-source library are included in offline navigation', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('a[href="./gerador-qr.html"]')).toBeAttached();
  const response = await page.request.get('/sw.js');
  const worker = await response.text();
  expect(worker).toContain('moz-saloes-shell-v25');
  expect(worker).toContain('./gerador-qr.html');
  expect(worker).toContain('./qrcode.js');
  const sitemap = await page.request.get('/sitemap.xml');
  expect(await sitemap.text()).toContain('/gerador-qr.html');
});

test('QR generator can receive a salon profile link from the owner growth kit', async ({ page }) => {
  await page.goto('/gerador-qr.html?url=' + encodeURIComponent('https://moz-saloes.github.io/MOZ-SALOES/salao/exemplo'));
  await expect(page.locator('#content')).toHaveValue('https://moz-saloes.github.io/MOZ-SALOES/salao/exemplo');
  await expect(page.locator('#preview img')).toBeVisible();
});
