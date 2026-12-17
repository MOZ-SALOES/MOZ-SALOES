const { test, expect } = require('@playwright/test');

// This one test verifies the real service worker. Other E2E tests block workers
// so deterministic Storage image routes cannot be bypassed.
test.use({
  serviceWorkers: 'allow',
  launchOptions: { args: ['--blink-settings=imagesEnabled=false'] },
});

test('navigating to another page never overwrites the cached homepage', async ({ page }) => {
  // Keep this service-worker-specific test independent from production Supabase.
  await page.route('**/*supabase-js@2*', route => route.abort());
  await page.route('**/app.js', route => route.fulfill({
    status: 200,
    contentType: 'application/javascript',
    body: '// Application data is intentionally disabled in this cache-only test.',
  }));
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.register('/sw.js');
  });
  await page.reload();
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await page.goto('/'); // Cache a homepage navigation after the worker controls this page.
  await page.goto('/ecossistema.html');
  const workerSource = await (await page.request.get('/sw.js')).text();
  const cacheName = workerSource.match(/const CACHE_NAME='([^']+)'/)?.[1];
  expect(cacheName).toMatch(/^moz-saloes-shell-v[0-9]+$/);
  const cachedHomepage = await page.evaluate(async name => {
    const cache = await caches.open(name);
    const response = await cache.match('./index.html');
    return response ? response.text() : '';
  }, cacheName);
  expect(cachedHomepage).toContain('id="q"');
});
