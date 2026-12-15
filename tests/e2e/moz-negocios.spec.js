const { test, expect } = require('@playwright/test');

const areas = [
  { title: 'Patrocínios e parcerias', href: './moz-parceiros.html' },
  { title: 'MOZ Produtos e fornecedores', href: './moz-produtos.html' },
  { title: 'MOZ Leads e rede de clientes', href: './moz-rede-clientes.html' },
  { title: 'MOZ EMPREGO', href: './moz-emprego.html' },
  { title: 'MOZ Academy', href: './academia.html' },
  { title: 'Dados e impacto', href: './moz-dados-impacto.html' },
  { title: 'MOZ Eventos', href: './moz-eventos.html' },
  { title: 'MOZ Divulga e campanhas', href: './moz-divulga.html' },
];

test('MOZ Negócios apresenta oito áreas comerciais com imagens e destinos reais', async ({ page, request }) => {
  await page.goto('/moz-negocios.html');
  await expect(page).toHaveTitle(/MOZ NEGÓCIOS/i);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('O próximo negócio da beleza');
  const cards = page.locator('.card');
  await expect(cards).toHaveCount(areas.length);

  for (let index = 0; index < areas.length; index++) {
    const area = areas[index];
    const card = cards.nth(index);
    await expect(card.getByRole('heading', { name: area.title, exact: true })).toBeVisible();
    const image = card.locator('img');
    await expect(image).toHaveAttribute('alt', /.+/);
    await expect(image).toHaveAttribute('loading', 'lazy');
    const link = card.getByRole('link');
    await expect(link).toHaveAttribute('href', area.href);
    const destination = await request.get(new URL(area.href, page.url()).toString());
    expect(destination.ok(), area.href + ' should resolve').toBeTruthy();
  }
});

test('MOZ Negócios mantém navegação e cartões utilizáveis em telemóvel', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/moz-negocios.html');
  await expect(page.getByRole('navigation', { name: 'Navegação principal' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Quero patrocinar ou investir' })).toBeVisible();
  await expect(page.locator('.card')).toHaveCount(8);
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
  }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport + 1);
});

test('página comercial apresenta proposta sem prometer resultados não medidos', async ({ page }) => {
  await page.goto('/moz-negocios.html');
  await expect(page.locator('#model-title')).toContainText('Como o ecossistema pode gerar receitas');
  await expect(page.locator('.note')).toContainText('não garante vendas');
  await expect(page.locator('.note')).toContainText('não são vendidos');
  await expect(page.getByRole('link', { name: 'Submeter uma proposta' })).toHaveAttribute('href', './oportunidades.html');
});

test('homepage directs visitors to the commercial ecosystem hub', async ({ page }) => {
  await page.goto('/');
  const entry = page.getByRole('link', { name: 'Explorar o ecossistema de negócios' });
  await expect(entry).toHaveAttribute('href', './moz-negocios.html');
});

const visualPages = [
  '/moz-parceiros.html',
  '/moz-produtos.html',
  '/moz-rede-clientes.html',
  '/moz-emprego.html',
  '/academia.html',
  '/moz-dados-impacto.html',
  '/moz-eventos.html',
  '/moz-divulga.html',
  '/oportunidades.html',
];

test('cada área comercial apresenta uma fotografia ilustrativa acessível', async ({ page }) => {
  for (const path of visualPages) {
    await page.goto(path);
    const visual = page.locator('figure.visual-example');
    await expect(visual, path + ' should show an illustrative image').toBeVisible();
    const image = visual.locator('img');
    await expect(image).toHaveAttribute('alt', /.+/);
    await expect(image).toHaveAttribute('loading', 'lazy');
    await expect(image).toHaveAttribute('src', /^https:\/\/images\.unsplash\.com\//);
    await expect(visual.locator('figcaption')).not.toBeEmpty();
  }
});

test('fotografias das áreas comerciais não provocam overflow em ecrãs móveis', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  for (const path of visualPages) {
    await page.goto(path);
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
    }));
    expect(dimensions.document, path + ' should not overflow horizontally').toBeLessThanOrEqual(dimensions.viewport + 1);
    await expect(page.locator('figure.visual-example img')).toBeVisible();
  }
});
