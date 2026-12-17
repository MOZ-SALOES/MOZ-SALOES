const { test: base, expect } = require('@playwright/test');

// Public salon photos are replaced with a tiny deterministic image in E2E.
// The automatic fixture applies to every test while preserving image decoding,
// local uploads, canvas operations and all non-GET Storage requests.
const tinyPng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/0S8AAAAASUVORK5CYII=',
  'base64'
);

const test = base.extend({
  storageImageEgressGuard: [async ({ page }, use) => {
    await page.route('**/storage/v1/object/public/salon-images/**', async route => {
      if (route.request().method() !== 'GET') {
        await route.continue();
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'image/png',
        headers: { 'cache-control': 'no-store' },
        body: tinyPng,
      });
    });
    await use();
  }, { auto: true }],
});

module.exports = { test, expect };
