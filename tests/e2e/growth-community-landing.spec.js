const { test, expect } = require('./fixtures');

test('growth landing page speaks to customers, salon owners and developers without false social proof', async ({ page }) => {
  await page.goto('/crescer.html');
  await expect(page).toHaveTitle(/Faz parte do MOZ SALÕES/i);
  await expect(page.locator('h1')).toContainText('O teu trabalho merece ser encontrado');
  await expect(page.locator('body')).toContainText('Pesquisa gratuita');
  await expect(page.locator('body')).toContainText('Sem comissão sobre pagamentos');
  await expect(page.locator('body')).toContainText('Não prometemos financiamento, emprego ou remuneração');
  await expect(page.locator('a[href="./index.html#publishSalonNav"]').first()).toBeVisible();

  // Assert the real public email CTA rather than an obsolete label from the previous GitHub-link design.
  const developmentContact = page.locator('a[href^="mailto:mozdigitalmarket@gmail.com"][href*="Proposta%20de%20desenvolvimento"]');
  await expect(developmentContact).toBeVisible();
  await expect(developmentContact).toContainText('mozdigitalmarket@gmail.com');
});

test('local salon presentation assistant generates editable copy without external AI or network requests', async ({ page }) => {
  await page.goto('/crescer.html');
  await page.locator('#businessName').fill('Salão Teste');
  await page.locator('#businessArea').fill('Matola');
  await page.locator('#businessServices').fill('Tranças e manicure');
  await page.locator('#businessStrength').selectOption({value:'atendimento próximo e cuidado'});
  await page.getByRole('button', {name:'Criar a minha apresentação'}).click();
  await expect(page.locator('#profileOutput')).toContainText('Salão Teste — Matola');
  await expect(page.locator('#profileOutput')).toContainText('Tranças e manicure');
  await expect(page.locator('#copyProfile')).toBeEnabled();
  const source = await page.locator('script').textContent();
  expect(source).not.toContain('fetch(');
  expect(source).not.toContain('XMLHttpRequest');
  await page.locator('#resetTool').click();
  await expect(page.locator('#copyProfile')).toBeDisabled();
  await expect(page.locator('#profileOutput')).toContainText('A tua descrição e mensagem');
});

test('homepage links to the growth and participation landing page', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('a[href="./crescer.html"]')).toBeAttached();
});

test('growth landing page is included in offline shell and sitemap', async ({ page }) => {
  await page.goto('/');
  const worker = await (await page.request.get('/sw.js')).text();
  expect(worker).toContain("'./crescer.html'");
  const sitemap = await (await page.request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('/crescer.html');
});
