const { test, expect } = require('@playwright/test');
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
