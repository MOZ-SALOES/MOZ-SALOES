const { test, expect } = require('./fixtures');
const fs = require('node:fs');

test('MOZ PARCERIAS presents the institutional and sponsorship areas', async ({ page }) => {
  await page.goto('/moz-parceiros.html');
  await expect(page).toHaveTitle(/MOZ PARCERIAS & INVESTIMENTO/i);
  await expect(page.locator('h1')).toContainText('Parcerias que transformam oportunidades');
  await expect(page.locator('#institucional')).toContainText('A nossa missão');
  await expect(page.locator('#oportunidades')).toContainText('Conectividade e inclusão digital');
  await expect(page.locator('#oportunidades')).toContainText('Investimento e parceria estratégica');
  await expect(page.locator('#impacto')).toContainText('MOZ IMPACTO');
  await expect(page.locator('#proposta')).toBeVisible();
});

test('partnership proposal form requires consent and valid organization contact', async ({ page }) => {
  await page.goto('/moz-parceiros.html');
  const form = page.locator('#proposalForm');
  await expect(form.locator('#organization')).toHaveAttribute('required', '');
  await expect(form.locator('#contactEmail')).toHaveAttribute('type', 'email');
  await expect(form.locator('#proposal')).toHaveAttribute('minlength', '20');
  await expect(form.locator('#consent')).toHaveAttribute('required', '');
  await form.locator('#organization').fill('Empresa de Teste');
  await form.locator('#organizationType').selectOption({ label: 'Marca ou fabricante' });
  await form.locator('#contactName').fill('Contacto Teste');
  await form.locator('#contactEmail').fill('email-invalido');
  await form.locator('#interestArea').selectOption({ label: 'Patrocínio de uma área ou campanha' });
  await form.locator('#proposal').fill('Esta é uma proposta de teste com conteúdo suficiente.');
  expect(await form.locator('#contactEmail').evaluate(input => input.validity.typeMismatch)).toBe(true);
  await form.locator('#contactEmail').fill('contacto@example.org');
  expect(await form.evaluate(element => element.checkValidity())).toBe(false);
  await form.locator('#consent').check();
  expect(await form.evaluate(element => element.checkValidity())).toBe(true);
});

test('administrative panel stays hidden until explicitly opened', async ({ page }) => {
  await page.goto('/moz-parceiros.html');
  await expect(page.locator('#adminLogin')).toBeHidden();
  await expect(page.locator('#adminDashboard')).toBeHidden();
  await page.locator('#adminAccessToggle').click();
  await expect(page.locator('#adminLogin')).toBeVisible();
  await expect(page.locator('#adminEmail')).toBeVisible();
  await expect(page.locator('#adminDashboard')).toBeHidden();
});

test('MOZ PARCERIAS remains usable on a narrow mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('/moz-parceiros.html');
  await expect(page.locator('#proposalForm')).toBeVisible();
  await expect(page.locator('#submitProposal')).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.client);
});

test('partnership migration protects proposals and restricts administration', async () => {
  const sql = fs.readFileSync('supabase/migrations/20261208185022_create_moz_partnerships_and_impact.sql', 'utf8');
  expect(sql).toContain('alter table public.moz_partner_proposals enable row level security');
  expect(sql).toContain('grant insert (');
  expect(sql).toContain('moz_partner_proposals_admin_select');
  expect(sql).toContain('using ((select private.is_admin()))');
  expect(sql).toContain('moz_impact_projects_public_select');
  expect(sql).toContain('moz_partners_public_select');
  expect(sql).toContain('enforce_moz_partner_proposal_rate_limit');
});


test('email fallback preserves the complete partnership proposal when Supabase is unavailable', async ({ page }) => {
  await page.route('**/*supabase-js@2*', route => route.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  await page.goto('/moz-parceiros.html');
  await page.locator('#organization').fill('Marca Exemplo');
  await page.locator('#organizationType').selectOption({ label: 'Marca ou fabricante' });
  await page.locator('#contactName').fill('Gestora de Parcerias');
  await page.locator('#contactEmail').fill('gestora@example.co.mz');
  await page.locator('#contactPhone').fill('+258 841234567');
  await page.locator('#province').selectOption({ label: 'Maputo Cidade' });
  await page.locator('#interestArea').selectOption({ label: 'Patrocínio de uma área ou campanha' });
  await page.locator('#contributionType').selectOption({ label: 'Apoio financeiro' });
  await page.locator('#proposal').fill('Pretendemos apoiar uma campanha de formação para salões independentes.');
  await page.locator('#consent').check();
  await page.locator('#submitProposal').click();
  await expect(page.locator('#fallbackEmail')).toBeVisible();
  const href = await page.locator('#fallbackEmail').getAttribute('href');
  const parsed = new URL(href);
  expect(parsed.protocol).toBe('mailto:');
  expect(parsed.searchParams.get('subject')).toContain('Marca Exemplo');
  const body = parsed.searchParams.get('body');
  expect(body).toContain('gestora@example.co.mz');
  expect(body).toContain('+258 841234567');
  expect(body).toContain('Maputo Cidade');
  expect(body).toContain('Apoio financeiro');
  expect(body).toContain('campanha de formação para salões independentes');
});

test('email fallback also preserves the proposal when database insertion fails', async ({ page }) => {
  await page.route('**/*supabase-js@2*', route => route.fulfill({
    status: 200,
    contentType: 'application/javascript',
    body: `window.supabase={createClient:()=>({from:()=>({insert:async()=>({error:{message:'Falha simulada'}})})})};`
  }));
  await page.goto('/moz-parceiros.html');
  await page.locator('#organization').fill('Fornecedor de Teste');
  await page.locator('#organizationType').selectOption({ label: 'Fornecedor ou distribuidor' });
  await page.locator('#contactName').fill('Contacto de Teste');
  await page.locator('#contactEmail').fill('teste@example.co.mz');
  await page.locator('#interestArea').selectOption({ label: 'Produtos, fornecedores e distribuição' });
  await page.locator('#proposal').fill('Disponibilizamos produtos e equipamentos para profissionais de beleza.');
  await page.locator('#consent').check();
  await page.locator('#submitProposal').click();
  await expect(page.locator('#proposalStatus')).toContainText('dados foram preparados para envio por email');
  const href = await page.locator('#fallbackEmail').getAttribute('href');
  expect(new URL(href).searchParams.get('body')).toContain('Disponibilizamos produtos e equipamentos');
});
