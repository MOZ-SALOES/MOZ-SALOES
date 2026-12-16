const { test, expect } = require('@playwright/test');

test('MOZ NEGÓCIOS hub has eight working paths and responsive accessible cards', async ({ page }) => {
  await page.goto('/moz-negocios.html');
  await expect(page).toHaveTitle(/MOZ NEGÓCIOS/i);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('O próximo negócio da beleza pode começar aqui');
  await page.goto('/');
  await expect(page.locator('.moz-urgent-entry a[href="./moz-negocios.html"]')).toBeVisible();
  await page.goto('/moz-negocios.html');
  const cards = page.locator('.cards > .card');
  await expect(cards).toHaveCount(12);
  await expect(cards.nth(0)).toContainText('Patrocínios e parcerias');
  await expect(cards.nth(1)).toContainText('MOZ Produtos e fornecedores');
  await expect(cards.nth(3)).toContainText('MOZ EMPREGO');
  await expect(cards.nth(7)).toContainText('MOZ Divulga e campanhas');
  await expect(cards.nth(8)).toContainText('Cosmética e cuidados profissionais');
  await expect(cards.nth(9)).toContainText('Equipamentos para salões');
  await expect(cards.nth(10)).toContainText('Parceiros tecnológicos');
  await expect(cards.nth(11)).toContainText('Agências e criadores');
  await expect(page.locator('.model-grid > .model-item')).toHaveCount(12);
  for (const card of await cards.all()) {
    await expect(card.locator('img')).toHaveAttribute('alt', /.+/);
    await expect(card.locator('a')).toHaveAttribute('href', /^\.\//);
    const href = await card.locator('a').getAttribute('href');
    const response = await page.request.get(new URL(href, page.url()).toString());
    expect(response.ok(), 'Destino comercial indisponível: '+href).toBeTruthy();
  }
  await expect(page.locator('.model')).toContainText('negociação e pagamento são feitos fora da plataforma');
  await expect(page.locator('.model')).not.toContainText('comissões em vendas');
  await expect(page.locator('.note')).toContainText('não garante vendas, alcance ou resultados');
});

test('MOZ NEGÓCIOS page remains within mobile viewport', async ({ page }) => {
  for (const width of [320, 360, 390, 430, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/moz-negocios.html');
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
      body: document.body.scrollWidth
    }));
    expect(dimensions.document, 'Overflow no documento em '+width+'px').toBeLessThanOrEqual(dimensions.viewport);
    expect(dimensions.body, 'Overflow no body em '+width+'px').toBeLessThanOrEqual(dimensions.viewport);
  }
});
