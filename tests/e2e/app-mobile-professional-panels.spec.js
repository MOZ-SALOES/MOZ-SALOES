const { test, expect } = require('@playwright/test');

test('owner app workspace uses a compact role-specific layout on small screens', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.addInitScript(() => {
    const user = { id: 'owner-mobile', email: 'owner@example.com', user_metadata: { full_name: 'Dona do Salão' } };
    localStorage.setItem('sb-wxwbxvvjsgmsrukdfmzq-auth-token', JSON.stringify({ user }));
    localStorage.setItem('moz-app:profile:v1:owner-mobile', JSON.stringify({
      id: user.id, full_name: 'Dona do Salão', email: user.email, role: 'owner'
    }));
    localStorage.setItem('moz-app:owner-salons:v1:owner-mobile', JSON.stringify([{
      id: 'salon-1', name: 'Salão da Dona', status: 'active', provider_type: 'salon'
    }]));
    localStorage.setItem('moz-app:bookings:v1:owner-mobile', '[]');
    localStorage.setItem('moz-app:notifications:v1:owner-mobile', '[]');
  });
  await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
  await page.route('https://unpkg.com/**', route => route.abort());
  await page.goto('/app.html');

  await expect(page.locator('#signedInArea')).toBeVisible();
  await expect(page.locator('body')).toHaveAttribute('data-workspace-role', 'owner');
  await expect(page.locator('#welcomeTitle')).toContainText('Dona');
  await expect(page.locator('#screen-home .quick-grid button')).toHaveCount(4);
  await expect(page.locator('#ownerAppPanel')).toBeVisible();
  await expect(page.locator('.owner-app-action')).toHaveCount(6);
  await expect(page.locator('#ownerAppPanel')).toContainText('MOZ CAIXA');
  await expect(page.locator('#ownerAppPanel')).toContainText('MOZ METAS');

  const metrics = await page.evaluate(() => {
    const tile = document.querySelector('#screen-home .quick-grid button');
    const tab = document.querySelector('.app-tabbar button');
    return {
      columns: getComputedStyle(document.querySelector('.quick-grid')).gridTemplateColumns,
      tileHeight: tile.getBoundingClientRect().height,
      tabHeight: tab.getBoundingClientRect().height,
      scrollWidth: document.documentElement.scrollWidth,
      viewportWidth: window.innerWidth
    };
  });
  expect(metrics.columns.split(' ').length).toBe(2);
  expect(metrics.tileHeight).toBeGreaterThanOrEqual(90);
  expect(metrics.tabHeight).toBeGreaterThanOrEqual(44);
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.viewportWidth);
});

test('app shell exposes role-specific compact panel styles without shrinking touch targets', async ({ page }) => {
  await page.goto('/app.html');
  const css = await (await page.request.get('/app-shell.css')).text();
  const app = await (await page.request.get('/app-shell.js')).text();
  expect(css).toContain('body[data-workspace-role="owner"]');
  expect(css).toContain('.owner-app-grid');
  expect(app).toContain("$('ownerAppPanel').hidden=!state.ownerSalons.length");
  expect(css).toContain('@media(max-width:380px)');
  expect(css).toContain('min-height:92px');
  expect(css).toContain('min-height:48px');
  expect(app).toContain("document.body.dataset.workspaceRole=state.ownerSalons.length?'owner'");
});
