const { test, expect } = require('@playwright/test');

const institutionalRoutes = [
  '/desenvolvedores.html',
  '/ecossistema.html',
  '/moz-impacto.html',
  '/moz-laboratorio.html',
  '/oportunidades.html',
  '/parcerias.html'
];

test('public site pages do not expose repository or source-code links', async ({ page }) => {
  for (const route of ['/', ...institutionalRoutes]) {
    await page.goto(route);
    await expect(page.locator('a[href*="github.com"]'), `Link público para GitHub em ${route}`).toHaveCount(0);
  }
});

test('main navigation keeps technical repository areas out of the public tools menu', async ({ page }) => {
  await page.goto('/');
  if (await page.locator('#mozIntro').isVisible()) await page.locator('#enterMozSite').click();
  const menu = page.locator('#mozToolsMenu');
  await menu.locator('summary').click();
  await expect(menu.locator('a[href="./desenvolvedores.html"]')).toHaveCount(0);
  await expect(menu.locator('a[href="./moz-laboratorio.html"]')).toHaveCount(0);
});
