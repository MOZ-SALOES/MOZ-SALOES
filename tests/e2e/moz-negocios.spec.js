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

test('hub distingue ferramentas locais de serviços com integração real', async ({ page }) => {
  await page.goto('/moz-negocios.html');
  await expect(page.locator('.card').filter({ has: page.getByRole('heading', { name: 'MOZ Produtos e fornecedores' }) })).toContainText('guarda cotações no teu dispositivo');
  await expect(page.locator('.card').filter({ has: page.getByRole('heading', { name: 'MOZ Leads e rede de clientes' }) })).toContainText('não são partilhados automaticamente');
  await expect(page.locator('.card').filter({ has: page.getByRole('heading', { name: 'MOZ Academy' }) })).toContainText('guardado neste dispositivo');
  await expect(page.locator('.card').filter({ has: page.getByRole('heading', { name: 'MOZ Eventos' }) })).toContainText('guarda rascunhos localmente');
  await expect(page.locator('.card').filter({ has: page.getByRole('heading', { name: 'MOZ Divulga e campanhas' }) })).toContainText('galeria do perfil');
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


test('fotografias ilustrativas carregam realmente, não apenas possuem um URL', async ({ page }) => {
  const paths = ['/moz-negocios.html', ...visualPages];
  for (const path of paths) {
    await page.goto(path);
    const images = page.locator(path === '/moz-negocios.html' ? '.card-media img' : 'figure.visual-example img');
    const count = await images.count();
    expect(count, path + ' should contain its expected visual assets').toBeGreaterThan(0);
    for (let index = 0; index < count; index++) {
      const image = images.nth(index);
      await image.scrollIntoViewIfNeeded();
      await expect.poll(async () => image.evaluate(img => ({
        complete: img.complete,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
        hidden: img.hidden,
      })), { timeout: 20000, message: path + ' image ' + index + ' should load successfully' }).toMatchObject({
        complete: true,
        naturalWidth: expect.any(Number),
        naturalHeight: expect.any(Number),
        hidden: false,
      });
      const dimensions = await image.evaluate(img => ({ width: img.naturalWidth, height: img.naturalHeight }));
      expect(dimensions.width, path + ' image ' + index + ' must have real pixels').toBeGreaterThan(0);
      expect(dimensions.height, path + ' image ' + index + ' must have real pixels').toBeGreaterThan(0);
    }
  }
});

test('MOZ Produtos permite guardar e comparar uma cotação local', async ({ page }) => {
  await page.goto('/moz-produtos.html');
  await page.locator('#product').fill('Champô profissional');
  await page.locator('#category').selectOption({ label: 'Champôs e cuidados capilares' });
  await page.locator('#supplier').fill('Fornecedor de teste');
  await page.locator('#price').fill('600');
  await page.locator('#quantity').fill('2');
  await page.locator('#unit').selectOption('litro');
  await page.locator('#date').fill('2026-12-15');
  await page.getByRole('button', { name: 'Guardar cotação' }).click();
  await expect(page.locator('#formStatus')).toContainText('Cotação guardada');
  await expect(page.locator('#quoteList')).toContainText('Champô profissional');
  await expect(page.locator('#quoteList')).toContainText('300,00 MT / litro');
  await expect(page.locator('#totalCount')).toHaveText('1');
});

test('MOZ Leads permite registar e acompanhar um parceiro local', async ({ page }) => {
  await page.goto('/moz-rede-clientes.html');
  await page.locator('#business').fill('Parceiro de teste Matola');
  await page.locator('#segment').selectOption({ label: 'Hotel / alojamento' });
  await page.locator('#area').fill('Matola');
  await page.locator('#offer').selectOption({ label: 'Serviços para hóspedes' });
  await page.locator('#leads').fill('3');
  await page.getByRole('button', { name: 'Guardar parceiro' }).click();
  await expect(page.locator('#formStatus')).toContainText('guardad');
  await expect(page.locator('#leadList')).toContainText('Parceiro de teste Matola');
  await expect(page.locator('#total')).toHaveText('1');
  await expect(page.locator('#referrals')).toHaveText('3');
});

test('MOZ Eventos calcula e guarda um rascunho de proposta', async ({ page }) => {
  await page.goto('/moz-eventos.html');
  await page.locator('#salon').fill('Salão de teste');
  await page.locator('.item-name').first().fill('Penteado');
  await page.locator('.item-qty').first().fill('2');
  await page.locator('.item-price').first().fill('500');
  await page.locator('#transport').fill('100');
  await page.getByRole('button', { name: 'Actualizar proposta' }).click();
  await expect(page.locator('#total')).toHaveText('1100,00 MT');
  await page.getByRole('button', { name: 'Guardar rascunho' }).click();
  await expect(page.locator('#saved')).toContainText('Salão de teste');
});

test('MOZ Academy grava progresso após resposta correcta', async ({ page }) => {
  await page.goto('/academia.html');
  const firstQuiz = page.locator('.card .quiz').first();
  await firstQuiz.locator('input[type="radio"][value="1"]').check();
  await firstQuiz.getByRole('button', { name: 'Verificar resposta' }).click();
  await expect(firstQuiz.locator('.feedback')).toContainText('Correcto');
  await expect(page.locator('#progressText')).toContainText('1 de 5 módulos concluídos');
});

test('MOZ Divulga gera um cartaz utilizável antes de activar as opções de partilha', async ({ page }) => {
  await page.goto('/moz-divulga.html');
  await page.locator('#business').fill('Salão de teste');
  await page.locator('#service').fill('Tranças e manicure');
  await page.locator('#url').fill('https://moz-saloes.github.io/MOZ-SALOES/');
  await page.getByRole('button', { name: 'Criar a minha divulgação' }).click();
  await expect(page.locator('#status')).toContainText('Material preparado');
  await expect(page.locator('#download')).toBeEnabled();
  await expect(page.locator('#share')).toBeEnabled();
  const canvas = await page.locator('#poster').evaluate(node => ({
    width: node.width,
    height: node.height,
    hasPixels: node.toDataURL('image/png').length > 1000,
  }));
  expect(canvas).toMatchObject({ width: 2160, height: 2700, hasPixels: true });
});

test('MOZ Negócios está incluído no shell offline da aplicação', async ({ page }) => {
  await page.goto('/moz-negocios.html');
  const response = await page.request.get('/sw.js');
  expect(response.ok()).toBeTruthy();
  const worker = await response.text();
  expect(worker).toContain("const CACHE_NAME='moz-saloes-shell-v44';");
  expect(worker).toContain("'./moz-negocios.html'");
});
