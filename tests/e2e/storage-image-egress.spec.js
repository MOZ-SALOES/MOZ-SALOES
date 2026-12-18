const { test, expect } = require('./fixtures');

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
test('homepage directory reads use local E2E fixtures, never production PostgREST', async ({ page }) => {
  const restResponses = [];
  page.on('response', async response => {
    if (!new URL(response.url()).pathname.startsWith('/rest/v1/')) return;
    restResponses.push({
      path: new URL(response.url()).pathname,
      status: response.status(),
      fixture: (await response.allHeaders())['x-moz-e2e-fixture'],
    });
  });

  await page.goto('/');
  await expect.poll(() => restResponses.length).toBeGreaterThanOrEqual(5);
  expect(restResponses.every(response => response.fixture === '1')).toBe(true);
  expect(restResponses.every(response => response.status === 200)).toBe(true);
  expect(restResponses.some(response => response.path.endsWith('/salons'))).toBe(true);
  expect(restResponses.some(response => response.path.endsWith('/categories'))).toBe(true);
});
test('Supabase and Storage fixtures also cover pages opened from the browser context', async ({ page, context }) => {
  const secondPage = await context.newPage();
  const restResponses = [];
  secondPage.on('response', async response => {
    if (!new URL(response.url()).pathname.startsWith('/rest/v1/')) return;
    restResponses.push((await response.allHeaders())['x-moz-e2e-fixture']);
  });
  await secondPage.goto('/');
  await expect.poll(() => restResponses.length).toBeGreaterThanOrEqual(5);
  expect(restResponses.every(value => value === '1')).toBe(true);
  await secondPage.close();
});
