const { test, expect } = require('@playwright/test');

// This one focused test re-enables image loading and substitutes a tiny local response
// for public salon photos, so the suite checks image rendering without downloading production files.
test.use({ launchOptions: { args: [] } });

const tinyPng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/0S8AAAAASUVORK5CYII=',
  'base64'
);

test('public salon photos render from a deterministic storage response in E2E', async ({ page }) => {
  const intercepted = [];
  await page.route('**/storage/v1/object/public/salon-images/**', async route => {
    intercepted.push(route.request().url());
    await route.fulfill({
      status: 200,
      contentType: 'image/png',
      headers: { 'cache-control': 'no-store' },
      body: tinyPng,
    });
  });

  await page.goto('/');
  const photos = page.locator('img[src*="/storage/v1/object/public/salon-images/"]');
  await expect(photos.first()).toBeAttached();
  await expect.poll(() => photos.evaluateAll(images =>
    images.some(image => image.complete && image.naturalWidth === 1 && image.naturalHeight === 1)
  )).toBe(true);
  expect(intercepted.length).toBeGreaterThan(0);
});
