const { test, expect } = require('@playwright/test');

test('installed app opens a dedicated interface rather than the public website', async ({ page }) => {
  await page.goto('/app.html');
  await expect(page).toHaveTitle(/MOZ SALÕES — Aplicação/);
  await expect(page.locator('.app-topbar')).toBeVisible();
  await expect(page.locator('#authPanel')).toBeVisible();
  await expect(page.locator('.app-tabbar')).toBeAttached();
  await expect(page.locator('header .main-nav')).toHaveCount(0);
  await expect(page.locator('#visitPublicSite')).toContainText('Visitar o site MOZ SALÕES');
  const app = await (await page.request.get('/app-shell.js')).text();
  expect(app).toContain("data-owner-action");
  expect(app).toContain("data-customer-action");
  expect(app).toContain("data-proposal-form");
  expect(app).toContain("user_notifications");
  expect(app).toContain("moz-app:notifications");
  expect(app).toContain("location.hash.replace");
  await expect(page.locator('#professionalToolsLink')).toHaveAttribute('data-go', 'tools');
  await expect(page.locator('#screen-tools')).toBeAttached();
  expect(app).toContain('calculateCommission');
  expect(app).toContain('calculateStock');
  expect(app).toContain('taskStorageKey');
});

test('PWA installation launches the dedicated app and offline cache includes its shell', async ({ page }) => {
  const manifestResponse = await page.request.get('/manifest.webmanifest');
  expect(manifestResponse.ok()).toBeTruthy();
  const manifest = await manifestResponse.json();
  expect(manifest.start_url).toBe('./app.html');
  expect(manifest.display).toBe('standalone');
  const worker = await (await page.request.get('/sw.js')).text();
  expect(worker).toContain('moz-saloes-shell-v28');
  expect(worker).toContain("'./app.html'");
  expect(worker).toContain("'./app-shell.js'");
  expect(worker).toContain("'./app-shell.css'");
  const homepage = await (await page.request.get('/')).text();
  expect(homepage).toContain('href="./app.html" class="pwa-install"');
});
