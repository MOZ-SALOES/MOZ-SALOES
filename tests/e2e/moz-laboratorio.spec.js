const { test, expect } = require('@playwright/test');

test('MOZ LABORATORIO publishes 100 searchable innovation challenges', async ({ page }) => {
  await page.goto('/moz-laboratorio.html');
  await expect(page).toHaveTitle(/MOZ LABORATÓRIO/i);
  await expect(page.locator('.stat strong').first()).toHaveText('100+');
  await expect(page.locator('#challengeList .challenge')).toHaveCount(100);
  await expect(page.locator('#count')).toContainText('100 de 100');

  await page.locator('#category').selectOption('Segurança e confiança');
  await expect(page.locator('#challengeList .challenge')).toHaveCount(10);
  await expect(page.locator('#challengeList')).toContainText('Revisão de políticas de acesso');

  await page.locator('#category').selectOption('');
  await page.locator('#category').selectOption('Dados e inteligência');
  await page.locator('#search').fill('relatório');
  await expect(page.locator('#challengeList .challenge')).toHaveCount(2);
  await expect(page.locator('#count')).toContainText('2 de 100');
});

test('MOZ LABORATORIO is linked across the ecosystem and cached for offline use', async ({ page }) => {
  await page.goto('/index.html');
  await expect(page.locator('a[href="./moz-laboratorio.html"]').first()).toBeAttached();
  await page.goto('/ecossistema.html');
  await expect(page.locator('a[href="./moz-laboratorio.html"]').first()).toBeVisible();
  await page.goto('/desenvolvedores.html');
  await expect(page.locator('a[href="./moz-laboratorio.html"]').first()).toBeVisible();
  await page.goto('/oportunidades.html');
  await expect(page.locator('a[href="./moz-laboratorio.html"]').first()).toBeVisible();
  await page.goto('/moz-impacto.html');
  await expect(page.locator('a[href="./moz-laboratorio.html"]').first()).toBeVisible();

  const worker = await (await page.request.get('/sw.js')).text();
  expect(worker).toContain("const CACHE_NAME='moz-saloes-shell-v39'");
  expect(worker).toContain("'./moz-laboratorio.html'");
  const sitemap = await (await page.request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('/moz-laboratorio.html');
});

test('MOZ LABORATORIO is readable on mobile without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('/moz-laboratorio.html');
  await expect(page.locator('#search')).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth
  }));
  expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.client);
});
