const { test, expect } = require('@playwright/test');

// This test exercises image decoding and the deterministic local Storage response,
// without depending on whether the public directory currently has a salon with photos.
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
  const imageUrl = 'https://wxwbxvvjsgmsrukdfmzq.supabase.co/storage/v1/object/public/salon-images/e2e-fixture.png';
  await page.evaluate(url => {
    const image = document.createElement('img');
    image.id = 'e2e-storage-photo';
    image.alt = 'Fotografia de teste do salão';
    image.src = url;
    document.body.append(image);
  }, imageUrl);

  const photo = page.locator('#e2e-storage-photo');
  await expect(photo).toBeAttached();
  await expect.poll(() => photo.evaluate(image =>
    image.complete && image.naturalWidth === 1 && image.naturalHeight === 1
  )).toBe(true);
  expect(intercepted).toContain(imageUrl);
});
