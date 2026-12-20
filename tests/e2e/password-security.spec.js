const { test, expect } = require('./fixtures');

test('free password screening sends only a five-character hash prefix', async ({ page }) => {
  const password = 'MOZ-SALOES-test-password-2026!';
  const hashPrefix = 'DF9C5';
  let requestedUrl = '';
  await page.route('https://api.pwnedpasswords.com/range/**', async route => {
    requestedUrl = route.request().url();
    await route.fulfill({ status: 200, contentType: 'text/plain', body: '00000000000000000000000000000000000:2\\n' });
  });
  await page.goto('/');
  const result = await page.evaluate(async value => window.MozPasswordSecurity.check(value), password);
  expect(result).toEqual({ checked: true, compromised: false });
  expect(requestedUrl).toBe('https://api.pwnedpasswords.com/range/' + hashPrefix);
  expect(requestedUrl).not.toContain(password);
});

test('free password screening detects a leaked password suffix without sending the full hash', async ({ page }) => {
  const password = 'MOZ-SALOES-known-leaked-password';
  const hashPrefix = '5E00F';
  const hashSuffix = '511349C771FD1C7697F6BB4EA33E57443E2';
  let requestedUrl = '';
  await page.route('https://api.pwnedpasswords.com/range/**', async route => {
    requestedUrl = route.request().url();
    await route.fulfill({ status: 200, contentType: 'text/plain', body: hashSuffix + ':42\\n' });
  });
  await page.goto('/');
  const result = await page.evaluate(async value => window.MozPasswordSecurity.check(value), password);
  expect(result).toEqual({ checked: true, compromised: true });
  expect(requestedUrl).toBe('https://api.pwnedpasswords.com/range/' + hashPrefix);
  expect(requestedUrl).not.toContain(hashSuffix);
});

test('public image uploads keep immutable objects cached for one year', async ({ request }) => {
  const app = await (await request.get('/app.js')).text();
  expect(app).toContain("cacheControl:'31536000'");
  expect((app.match(/cacheControl:'31536000'/g) || []).length).toBeGreaterThanOrEqual(3);
  const appShell = await (await request.get('/app-shell.js')).text();
  expect(appShell).toContain("cacheControl:'31536000'");
  const worker = await (await request.get('/sw.js')).text();
  expect(worker).toContain('moz-saloes-shell-v52');
  expect(worker).toContain('moz-saloes-public-images-v1');
});
