const { test, expect } = require('@playwright/test');

const keyRoutes = [
  '/',
  '/app.html',
  '/ecossistema.html',
  '/moz-emprego.html',
  '/moz-divulga.html',
  '/moz-dados-impacto.html'
];

test('primary site navigation exposes working landmarks and key destinations', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  await page.goto('/');
  await expect(page).toHaveTitle(/MOZ SALÕES/i);
  await expect(page.getByRole('navigation', { name: 'Navegação principal' })).toBeAttached();
  await expect(page.locator('#main-content')).toBeAttached();
  await expect(page.locator('a.skip-link')).toHaveAttribute('href', '#main-content');

  const routes = await Promise.all(keyRoutes.map(async route => {
    const response = await page.request.get(route);
    return { route, status: response.status() };
  }));
  expect(routes.filter(route => route.status !== 200)).toEqual([]);
  expect(pageErrors).toEqual([]);
});

test('main tools menu opens, exposes links and closes with Escape', async ({ page }) => {
  await page.goto('/');
  if (await page.locator('#mozIntro').isVisible()) await page.locator('#enterMozSite').click();

  const menu = page.locator('#mozToolsMenu');
  await menu.locator('summary').click();
  await expect(menu.locator('.moz-tools-panel')).toBeVisible();
  await expect(menu.getByRole('link', { name: /Aplicação MOZ SALÕES/ })).toHaveAttribute('href', './app.html');
  await expect(menu.getByRole('link', { name: /MOZ EMPREGO/ })).toHaveAttribute('href', './moz-emprego.html');
  await page.keyboard.press('Escape');
  await expect(menu).not.toHaveAttribute('open', '');
});

test('quick navigation destinations point to real sections on the homepage', async ({ page }) => {
  await page.goto('/');
  const quickNav = page.locator('.mobile-quick-nav');
  const links = await quickNav.locator('a[href^="#"]').evaluateAll(nodes => nodes.map(node => node.getAttribute('href')));
  expect(links.length).toBeGreaterThan(0);
  for (const href of links) {
    const target = page.locator(href);
    await expect(target, `Destino de navegação inexistente: ${href}`).toHaveCount(1);
  }
  await expect(page.locator('#mobileAccountNav')).toHaveAttribute('type', 'button');
  await expect(page.locator('#mobileRegisterNav')).toHaveAttribute('type', 'button');
});

test('homepage and dedicated app do not introduce horizontal page overflow at common widths', async ({ page }) => {
  const widths = [320, 360, 390, 430, 768, 1024, 1280, 1440];
  for (const route of ['/', '/app.html']) {
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(route);
      const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        document: document.documentElement.scrollWidth,
        body: document.body.scrollWidth
      }));
      expect(
        dimensions.document,
        `${route} tem overflow horizontal em ${width}px (documento: ${dimensions.document}px)`
      ).toBeLessThanOrEqual(dimensions.viewport);
      expect(
        dimensions.body,
        `${route} tem overflow horizontal no body em ${width}px (body: ${dimensions.body}px)`
      ).toBeLessThanOrEqual(dimensions.viewport);
    }
  }
});

test('navigation and settings remain operable by keyboard on mobile and desktop', async ({ page }) => {
  await page.goto('/');
  if (await page.locator('#mozIntro').isVisible()) await page.locator('#enterMozSite').click();

  const settings = page.locator('#mozSettingsSummary');
  await settings.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#mozThemeSelect')).toBeVisible();
  await page.locator('#mozThemeSelect').focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-moz-theme', 'light');
  await expect(page.locator('#mozPreferencesStatus')).toBeVisible();
});
