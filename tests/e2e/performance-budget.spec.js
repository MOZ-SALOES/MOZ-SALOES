const { test, expect } = require('@playwright/test');

test('homepage opens and exposes the main directory controls', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/MOZ SALÕES/i);
  await expect(page.locator('#q')).toBeVisible();
  await expect(page.locator('#searchBtn')).toBeVisible();
  await expect(page.locator('#province')).toBeAttached();
  await expect(page.locator('#category')).toBeAttached();
});

test('account and salon registration entry points exist', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#ownerNav')).toBeAttached();
  await expect(page.locator('#publishSalonNav')).toBeAttached();
});

test('help centre is present without submitting forms or changing data', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#mozHelp')).toBeAttached();
  await expect(page.locator('#mozHelpLauncher')).toBeAttached();
});

test('booking flow explains published price and pending confirmation', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#bookingTransparency')).toBeAttached();
  await expect(page.locator('#bookingTransparency')).toContainText('não cobra taxa pela marcação');
  await expect(page.locator('#bookingTransparency')).toContainText('preço final');
});

test('partnership section uses formal commercial language', async ({ page }) => {
  await page.goto('/');
  const partnerships = page.locator('#mozPartners');
  await expect(partnerships).toContainText('Patrocínio comercial');
  await expect(partnerships).toContainText('Não são solicitados donativos');
  await expect(partnerships).not.toContainText('Patrocinadores e apoiantes');
});

test('directory includes private profile reporting and cloud-favourites guidance', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#favoritesSyncStatus')).toBeAttached();
  await expect(page.locator('#favoritesSyncStatus')).toContainText('sincronizar');
  await expect(page.locator('#salonReportDialog')).toBeAttached();
  await expect(page.locator('#salonReportForm')).toBeAttached();
  await expect(page.locator('#salonReportReason')).toContainText('Informação falsa ou enganosa');
});

test('appointment reference codes are stable and readable', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#bookingForm')).toBeAttached();
  const reference = await page.evaluate(() =>
    window.appointmentReference('12345678-1234-1234-1234-123456789abc')
  );
  expect(reference).toBe('MZ-1234567812');
});


test('installable PWA exposes its manifest and offline fallback', async ({ page }) => {
  await page.goto('/');
  const manifestLink = page.locator('link[rel="manifest"]');
  await expect(manifestLink).toHaveAttribute('href', './manifest.webmanifest');
  const manifestResponse = await page.request.get('/manifest.webmanifest');
  expect(manifestResponse.ok()).toBeTruthy();
  const manifest = await manifestResponse.json();
  expect(manifest.name).toContain('MOZ SALÕES');
  expect(manifest.display).toBe('standalone');
  const offlineResponse = await page.request.get('/offline.html');
  expect(offlineResponse.ok()).toBeTruthy();
  await expect(page.locator('body')).toContainText('MOZ SALÕES');
});

test('service worker versions static cache and excludes cross-origin APIs', async ({ page }) => {
  const response = await page.request.get('/sw.js');
  expect(response.ok()).toBeTruthy();
  const source = await response.text();
  const cacheName = source.match(/const CACHE_NAME='(moz-saloes-shell-v\d+)'/)?.[1];
  expect(cacheName, 'service worker must declare a versioned MOZ SALÕES shell cache').toBeTruthy();
  expect(source).toContain('if(url.origin!==self.location.origin)return');
  expect(source).toContain("request.mode==='navigate'");
  expect(source).toContain('const isStaticAsset=');
});


test('homepage keeps a bounded document and inline-script budget', async ({ page, request }) => {
  const response = await request.get('/');
  expect(response.ok()).toBeTruthy();
  const html = await response.text();
  const bytes = Buffer.byteLength(html, 'utf8');
  const inlineScripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
    .map((match) => match[1])
    .filter((script) => script.trim());
  const inlineJavaScriptBytes = Buffer.byteLength(inlineScripts.join('\n'), 'utf8');

  // Guardrails for gradual modularisation; these are budgets, not performance claims.
  expect(bytes, 'homepage HTML exceeded 270 KiB').toBeLessThan(270 * 1024);
  expect(inlineJavaScriptBytes, 'inline JavaScript exceeded 170 KiB').toBeLessThan(170 * 1024);

  await page.goto('/');
  await expect(page.locator('#results')).toBeAttached();
});

test('offline fallback announces connectivity changes accessibly', async ({ page, context }) => {
  await page.goto('/offline.html');
  const status = page.locator('#connectionStatus');
  const retry = page.locator('#retryConnection');
  await expect(status).toHaveAttribute('aria-live', 'polite');
  await expect(status).toHaveAttribute('role', 'status');
  await context.setOffline(true);
  await expect(status).toContainText('Sem ligação à Internet');
  await expect(retry).toHaveText('Tentar novamente');
  await context.setOffline(false);
  await expect(status).toContainText('a ligação voltou');
  await expect(retry).toHaveText('Voltar ao MOZ SALÕES');
});
