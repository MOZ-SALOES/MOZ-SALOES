const { test, expect } = require('@playwright/test');

const keyRoutes = [
  '/',
  '/app.html',
  '/ecossistema.html',
  '/moz-emprego.html',
  '/moz-divulga.html',
  '/moz-dados-impacto.html',
  '/moz-negocios.html'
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

test('urgent entry cards and drawer actions wrap at 320px without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/');
  if (await page.locator('#mozIntro').isVisible()) await page.locator('#enterMozSite').click();

  const urgent = page.locator('main .moz-urgent-entry').first();
  await expect(urgent).toBeVisible();
  const actions = urgent.locator(':scope > a');
  await expect(actions).toHaveCount(2);
  const actionDimensions = await actions.evaluateAll(nodes => nodes.map(node => {
    const rect = node.getBoundingClientRect();
    const style = getComputedStyle(node);
    return { width: rect.width, right: rect.right, whiteSpace: style.whiteSpace, scrollWidth: node.scrollWidth };
  }));
  for (const action of actionDimensions) {
    expect(action.width).toBeGreaterThan(0);
    expect(action.right).toBeLessThanOrEqual(321);
    expect(action.whiteSpace).not.toBe('nowrap');
    expect(action.scrollWidth).toBeLessThanOrEqual(action.width + 1);
  }

  const tools = page.locator('#service-tools');
  await tools.locator('summary').click();
  const drawerWidth = await tools.locator('.moz-drawer-content').evaluate(node => ({
    client: node.clientWidth, scroll: node.scrollWidth
  }));
  expect(drawerWidth.scroll).toBeLessThanOrEqual(drawerWidth.client + 1);
});

test('homepage and dedicated app do not introduce horizontal page overflow at common widths', async ({ page }) => {
  const widths = [320, 360, 390, 430, 768, 1024, 1280, 1440];
  for (const route of ['/', '/app.html']) {
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(route);
      const dimensions = await page.evaluate(() => {
        const viewport = document.documentElement.clientWidth;
        const offenders = [...document.querySelectorAll('body *')].map(element => {
          const rect = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          return {
            element: element.tagName.toLowerCase(),
            id: element.id || '',
            className: typeof element.className === 'string' ? element.className : '',
            left: Math.round(rect.left),
            right: Math.round(rect.right),
            width: Math.round(rect.width),
            position: style.position,
            minWidth: style.minWidth
          };
        }).filter(item => item.width > viewport + 1 || item.right > viewport + 1 || item.left < -1)
          .sort((a, b) => b.right - a.right)
          .slice(0, 12);
        const rootStyle = getComputedStyle(document.documentElement);
        const bodyStyle = getComputedStyle(document.body);
        const internalOverflow = [...document.querySelectorAll('body *')].map(element => {
          const style = getComputedStyle(element);
          const rect = element.getBoundingClientRect();
          return {
            tag: element.tagName.toLowerCase(),
            id: element.id || '',
            className: typeof element.className === 'string' ? element.className : '',
            clientWidth: element.clientWidth,
            scrollWidth: element.scrollWidth,
            left: Math.round(rect.left),
            right: Math.round(rect.right),
            whiteSpace: style.whiteSpace,
            overflowX: style.overflowX
          };
        }).filter(item => item.clientWidth > 0 && item.scrollWidth > item.clientWidth + 1)
          .sort((a, b) => (b.scrollWidth - b.clientWidth) - (a.scrollWidth - a.clientWidth))
          .slice(0, 15);
        const pseudoOffenders = [...document.querySelectorAll('body,body *')].flatMap(element =>
          ['::before', '::after'].map(pseudo => {
            const style = getComputedStyle(element, pseudo);
            const parent = element.getBoundingClientRect();
            const width = Number.parseFloat(style.width) || 0;
            const left = Number.parseFloat(style.left);
            const right = Number.parseFloat(style.right);
            return {
              owner: element.id ? '#' + element.id : element.tagName.toLowerCase() + (typeof element.className === 'string' && element.className ? '.' + element.className.trim().replace(/\\s+/g, '.') : ''),
              pseudo, content: style.content, position: style.position, width: Math.round(width),
              left: Number.isFinite(left) ? Math.round(parent.left + left) : null,
              right: Number.isFinite(right) ? Math.round(parent.right - right) : null,
              transform: style.transform
            };
          })
        ).filter(item => item.content !== 'none' && item.content !== 'normal' &&
          (item.width > viewport + 1 || (item.right !== null && item.right > viewport + 1) || (item.left !== null && item.left < -1)))
          .slice(0, 20);
        return {
          viewport,
          innerWidth: window.innerWidth,
          outerWidth: window.outerWidth,
          visualViewport: window.visualViewport ? {
            width: Math.round(window.visualViewport.width),
            scale: window.visualViewport.scale
          } : null,
          screenWidth: window.screen.width,
          rootRect: Math.round(document.documentElement.getBoundingClientRect().width),
          bodyRect: Math.round(document.body.getBoundingClientRect().width),
          rootZoom: rootStyle.zoom,
          bodyZoom: bodyStyle.zoom,
          rootTransform: rootStyle.transform,
          bodyTransform: bodyStyle.transform,
          document: document.documentElement.scrollWidth,
          body: document.body.scrollWidth,
          offenders,
          pseudoOffenders,
          safeViewport: rootStyle.getPropertyValue('--moz-safe-viewport-width').trim(),
          internalOverflow
        };
      });
      expect(
        dimensions.document,
        `${route} tem overflow horizontal em ${width}px (viewport: ${JSON.stringify({viewport:dimensions.viewport,innerWidth:dimensions.innerWidth,outerWidth:dimensions.outerWidth,visualViewport:dimensions.visualViewport,screenWidth:dimensions.screenWidth,rootRect:dimensions.rootRect,bodyRect:dimensions.bodyRect,rootZoom:dimensions.rootZoom,bodyZoom:dimensions.bodyZoom,rootTransform:dimensions.rootTransform,bodyTransform:dimensions.bodyTransform})}; documento: ${dimensions.document}px; elementos: ${JSON.stringify(dimensions.offenders)}; pseudo-elementos: ${JSON.stringify(dimensions.pseudoOffenders)}; viewport seguro: ${dimensions.safeViewport}; overflow interno: ${JSON.stringify(dimensions.internalOverflow)})`
      ).toBeLessThanOrEqual(dimensions.viewport);
      expect(
        dimensions.body,
        `${route} tem overflow horizontal no body em ${width}px (body: ${dimensions.body}px; elementos: ${JSON.stringify(dimensions.offenders)})`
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
