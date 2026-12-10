const { test, expect } = require('@playwright/test');

test('dedicated app offers a working native share entry point for organic discovery', async ({ page }) => {
  await page.goto('/app.html');
  await expect(page.locator('#appSharePlatform')).toBeAttached();
  await expect(page.locator('#appSharePlatformStatus')).toHaveAttribute('aria-live', 'polite');
  const app = await (await page.request.get('/app-shell.js')).text();
  expect(app).toContain('async function sharePlatform()');
  expect(app).toContain('navigator.share');
  // The implementation feature-detects the Clipboard API, then calls writeText.
  expect(app).toContain('navigator.clipboard?.writeText');
  expect(app).toContain('navigator.clipboard.writeText(url)');
  expect(app).toContain("appSharePlatform').addEventListener('click',sharePlatform)");
});

test('partner page explains the national growth path and transparent measurement', async ({ page }) => {
  await page.goto('/moz-parceiros.html');
  await expect(page.locator('#crescimento-nacional')).toBeVisible();
  await expect(page.locator('#crescimento-nacional')).toContainText('Consolidar a base');
  await expect(page.locator('#crescimento-nacional')).toContainText('Activar a rede nacional');
  await expect(page.locator('#crescimento-nacional')).toContainText('Preparar a expansão');
  await expect(page.locator('#crescimento-nacional')).toContainText('dados agregados');
  await expect(page.locator('#crescimento-nacional a[href="./app.html"]')).toBeVisible();
});
