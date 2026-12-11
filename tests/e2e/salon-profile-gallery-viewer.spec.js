const { test, expect } = require('@playwright/test');

test('generated salon profiles provide an enlarged gallery for cover, portfolio and transformations', async ({ page }) => {
  const response = await page.request.get('/scripts/generate-salon-pages.mjs');
  expect(response.ok()).toBeTruthy();
  const source = await response.text();
  expect(source).toContain('salonPhotoViewer');
  expect(source).toContain('dialog.showModal()');
  expect(source).toContain('.cover img,.photos img,.transformation-steps img');
  expect(source).toContain('Ampliar fotografia de capa');
  expect(source).toContain('Ampliar fotografia');
  expect(source).toContain('salonPhotoPrev');
  expect(source).toContain('salonPhotoNext');
  expect(source).toContain('tabindex="0" role="button"');
});

test('profile photo viewer supports keyboard navigation, focus control and reduced motion', async ({ page }) => {
  const response = await page.request.get('/scripts/generate-salon-pages.mjs');
  expect(response.ok()).toBeTruthy();
  const source = await response.text();
  expect(source).toContain('event.key==="ArrowLeft"');
  expect(source).toContain('event.key==="ArrowRight"');
  expect(source).toContain('touchstart');
  expect(source).toContain('touchend');
  expect(source).toContain('findIndex(item=>item.src===photo.src)');
  expect(source).toContain('event.key==="Tab"');
  expect(source).toContain('dialog.addEventListener("cancel"');
  expect(source).toContain('prefers-reduced-motion:reduce');
  expect(source).toContain('moz-saloes-site-preferences-v1');
  expect(source).toContain('preferences.motion===false');
});

test('salon profile gallery changes do not modify the dedicated app or booking flow', async ({ page }) => {
  const [app, booking] = await Promise.all([
    page.request.get('/app.html'),
    page.request.get('/index.html')
  ]);
  expect(app.ok() && booking.ok()).toBeTruthy();
  const appHtml = await app.text();
  const homeHtml = await booking.text();
  expect(appHtml).toContain('app-shell.js');
  expect(homeHtml).toContain('id="ownerPortfolioForm"');
  expect(homeHtml).toContain('id="ownerPortfolioFile"');
});
