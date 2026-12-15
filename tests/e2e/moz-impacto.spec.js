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
  expect(worker).toMatch(/const CACHE_NAME='moz-saloes-shell-v\d+'/);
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


test('MOZ IMPACTO submits a consented partnership proposal to the shared admin inbox', async ({ page }) => {
  let submitted = null;
  await page.route('**/*supabase-js@2*', route => route.fulfill({
    status: 200,
    contentType: 'application/javascript',
    body: `window.supabase={createClient:()=>({from:table=>({insert:async payload=>{window.__submittedTable=table;window.__submittedPayload=payload;return {error:null};}})})};`
  }));
  await page.goto('/moz-impacto.html');
  await page.locator('#org').fill('Marca Moçambicana');
  await page.locator('#contactName').fill('Ana');
  await page.locator('#contactEmail').fill('ana@example.co.mz');
  await page.locator('#partnerKind').selectOption('Marca ou fabricante');
  await page.locator('#program').selectOption('Cadeia de Produtos e Fornecedores');
  await page.locator('#contribution').fill('Produtos para demonstração e amostras.');
  await page.locator('#goals').fill('Apoiar a demonstração de produtos capilares em salões participantes.');
  await page.locator('[name="model"][value="Produtos ou equipamentos"]').check();
  await page.locator('#impactForm button[type="submit"]').click();
  await expect(page.locator('#submitPartnerProposal')).toBeEnabled();
  await page.locator('#impactConsent').check();
  await page.locator('#submitPartnerProposal').click();
  await expect(page.locator('#submissionStatus')).toContainText('Proposta recebida e registada');
  submitted = await page.evaluate(() => ({table:window.__submittedTable,payload:window.__submittedPayload}));
  expect(submitted.table).toBe('moz_partner_proposals');
  expect(submitted.payload.organization).toBe('Marca Moçambicana');
  expect(submitted.payload.organization_type).toBe('Marca ou fabricante');
  expect(submitted.payload.interest_area).toBe('Cadeia de Produtos e Fornecedores');
  expect(submitted.payload.proposal.length).toBeLessThanOrEqual(2500);
});

test('MOZ IMPACTO requires explicit consent before sending and prevents stale proposal submission', async ({ page }) => {
  await page.route('**/*supabase-js@2*', route => route.fulfill({
    status: 200, contentType: 'application/javascript',
    body: `window.supabase={createClient:()=>({from:()=>({insert:async()=>({error:null})})})};`
  }));
  await page.goto('/moz-impacto.html');
  await page.locator('#org').fill('Empresa Exemplo');
  await page.locator('#contactName').fill('Maria');
  await page.locator('#contactEmail').fill('maria@example.org');
  await page.locator('#partnerKind').selectOption('Outra organização');
  await page.locator('#program').selectOption('Proposta transversal');
  await page.locator('#goals').fill('Criar um piloto para apoiar profissionais de beleza.');
  await page.locator('#impactForm button[type="submit"]').click();
  await page.locator('#submitPartnerProposal').click();
  await expect(page.locator('#submissionStatus')).toContainText('confirma a autorização');
  await page.locator('#impactConsent').check();
  await page.locator('#goals').fill('Alteração depois da nota.');
  await expect(page.locator('#submitPartnerProposal')).toBeDisabled();
});


test('all MOZ IMPACTO programmes can independently submit a proposal to the shared inbox', async ({ page }) => {
  await page.route('**/*supabase-js@2*', route => route.fulfill({
    status: 200,
    contentType: 'application/javascript',
    body: `window.__impactSubmissions=[];window.supabase={createClient:()=>({from:table=>({insert:async payload=>{window.__impactSubmissions.push({table,payload});return {error:null};}})})};`
  }));
  await page.goto('/moz-impacto.html');
  await page.addStyleTag({ content: 'html{scroll-behavior:auto!important}*,*::before,*::after{scroll-behavior:auto!important;transition:none!important;animation:none!important}' });
  const programmeButtons = page.locator('[data-program]');
  const programmes = await programmeButtons.evaluateAll(nodes => nodes.map(node => node.dataset.program));
  expect(programmes.length).toBeGreaterThanOrEqual(7);
  expect(new Set(programmes).size).toBe(programmes.length);

  for (let index = 0; index < programmes.length; index++) {
    await programmeButtons.nth(index).click();
    await expect(page.locator('#program')).toHaveValue(programmes[index]);
    await page.locator('#org').fill('Organização MOZ IMPACTO ' + (index + 1));
    await page.locator('#contactName').fill('Responsável ' + (index + 1));
    await page.locator('#contactEmail').fill('impacto' + (index + 1) + '@example.co.mz');
    await page.locator('#partnerKind').selectOption('Outra organização');
    await page.locator('#goals').fill('Apoiar e desenvolver o programa ' + programmes[index] + ' em Moçambique.');
    await page.locator('#impactForm button[type="submit"]').click();
    await expect(page.locator('#submitPartnerProposal')).toBeEnabled();
    await page.locator('#impactConsent').check();
    await page.locator('#submitPartnerProposal').click();
    await expect(page.locator('#submissionStatus')).toContainText('Proposta recebida e registada');
    const saved = await page.evaluate(() => window.__impactSubmissions.at(-1));
    expect(saved.table).toBe('moz_partner_proposals');
    expect(saved.payload.organization).toBe('Organização MOZ IMPACTO ' + (index + 1));
    expect(saved.payload.interest_area).toBe(programmes[index]);
    expect(saved.payload.proposal).toContain('Apoiar e desenvolver o programa ' + programmes[index]);
    await page.locator('#impactForm').evaluate(form => form.reset());
  }
  const submissions = await page.evaluate(() => window.__impactSubmissions);
  expect(submissions).toHaveLength(programmes.length);
});
