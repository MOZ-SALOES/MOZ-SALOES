const { test, expect } = require('@playwright/test');

test('MOZ IMPACTO is linked from partner routes, SEO and offline cache', async ({ page }) => {
  await page.goto('/');
  await page.locator('#enterMozSite').click();
  await page.locator('#mozToolsMenu > summary').click();
  await expect(page.locator('#mozToolsMenu a[href="./moz-impacto.html"]')).toBeVisible();

  await page.goto('/moz-parceiros.html');
  await expect(page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('link', { name: 'MOZ IMPACTO' })).toBeVisible();
  await page.goto('/oportunidades.html');
  await expect(page.locator('a[href="./moz-impacto.html"]')).toBeVisible();
  await page.goto('/ecossistema.html');
  await expect(page.locator('a[href="./moz-impacto.html"]')).toBeVisible();

  const worker = await (await page.request.get('/sw.js')).text();
  expect(worker).toContain("const CACHE_NAME='moz-saloes-shell-v40'");
  expect(worker).toContain("'./moz-impacto.html'");
  const sitemap = await (await page.request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('/moz-impacto.html');
});

test('MOZ IMPACTO generates a complete partnership concept note', async ({ page }) => {
  await page.goto('/moz-impacto.html');
  await expect(page).toHaveTitle(/MOZ IMPACTO/i);
  await page.locator('[data-program="Academia e Bolsas"]').click();
  await expect(page.locator('#program')).toHaveValue('Academia e Bolsas');
  await page.locator('#org').fill('Empresa Exemplo');
  await page.locator('#contactName').fill('Maria');
  await page.locator('#contactEmail').fill('maria@example.co.mz');
  await page.locator('#partnerKind').selectOption('Marca ou fabricante');
  await page.locator('#contribution').fill('Formadores e materiais de formação');
  await page.locator('#goals').fill('Apoiar a capacitação técnica de profissionais de beleza.');
  await page.locator('[name="model"][value="Formação ou mentoria"]').check();
  await page.locator('#impactForm button[type="submit"]').click();

  const preview = page.locator('#previewText');
  await expect(preview).toContainText('MOZ IMPACTO — NOTA CONCEPTUAL DE PARCERIA');
  await expect(preview).toContainText('Empresa Exemplo');
  await expect(preview).toContainText('Academia e Bolsas');
  await expect(preview).toContainText('Formadores e materiais de formação');
  await expect(preview).toContainText('não um contrato');
  await expect(page.locator('#copyProposal')).toBeEnabled();
  await expect(page.locator('#printProposal')).toBeEnabled();
  await expect(page.locator('#emailProposal')).toBeEnabled();
});

test('MOZ IMPACTO validates required partner information and clears the generated proposal', async ({ page }) => {
  await page.goto('/moz-impacto.html');
  await page.locator('#org').fill('Organização');
  await page.locator('#contactName').fill('Contacto');
  await page.locator('#contactEmail').fill('email-inválido');
  expect(await page.locator('#contactEmail').evaluate(input => input.validity.typeMismatch)).toBe(true);
  await page.locator('#contactEmail').fill('contacto@example.org');
  await page.locator('#partnerKind').selectOption('Instituição pública / ONG');
  await page.locator('#program').selectOption('Beleza Responsável');
  await page.locator('#goals').fill('Criar materiais de sensibilização sobre boas práticas.');
  await page.locator('#impactForm button[type="submit"]').click();
  await expect(page.locator('#copyProposal')).toBeEnabled();
  await page.locator('#clearForm').click();
  await expect(page.locator('#copyProposal')).toBeDisabled();
  await expect(page.locator('#previewText')).toContainText('Preencha os campos obrigatórios');
});

test('MOZ IMPACTO remains readable on mobile without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('/moz-impacto.html');
  await expect(page.locator('#proposta')).toBeVisible();
  const dimensions = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
  expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.client);
  await expect(page.locator('#org')).toBeVisible();
});
