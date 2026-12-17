const { test: base, expect } = require('@playwright/test');

// Public salon photos are represented by a tiny deterministic image in browser tests.
// This preserves image decoding and canvas behaviour while preventing CI from repeatedly
// downloading production-sized files from the live Supabase Storage bucket.
const tinyPng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/0S8AAAAASUVORK5CYII=',
  'base64'
);

const test = base.extend({
  page: async ({ page }, use) => {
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
    await use(page);
  },
});

module.exports = { test, expect };
