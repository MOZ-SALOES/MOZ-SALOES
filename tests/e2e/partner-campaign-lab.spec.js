const { test, expect } = require('@playwright/test');

test('partner campaign lab previews sponsored content and builds a proposal', async ({ page }) => {
  await page.goto('/parcerias.html');
  await expect(page).toHaveTitle(/Laboratório de Parcerias/i);
  await expect(page.locator('#adPreview')).toContainText('Patrocinado');
  await page.locator('#company').fill('Empresa Exemplo');
  await page.locator('#contact').fill('Contacto Exemplo');
  await page.locator('#contactEmail').fill('contacto@example.co.mz');
  await page.locator('#campaign').fill('Campanha de demonstração');
  await page.locator('#headline').fill('Conhece a nossa iniciativa');
  await page.locator('#message').fill('Uma campanha de demonstração com mensagem transparente.');
  await page.locator('input[name="province"][value="Maputo Cidade"]').check();
  await page.locator('#generateBtn').click();
  await expect(page.locator('#briefOutput')).toContainText('Empresa Exemplo');
  await expect(page.locator('#briefOutput')).toContainText('Maputo Cidade');
  await expect(page.locator('#copyBtn')).toBeEnabled();
  await expect(page.locator('#emailBtn')).toHaveAttribute('href', /mailto:mozdigitalmarket@gmail.com/);
});

test('partner campaign lab rejects an end date before the start date', async ({ page }) => {
  await page.goto('/parcerias.html');
  await page.locator('#company').fill('Empresa Exemplo');
  await page.locator('#contact').fill('Contacto Exemplo');
  await page.locator('#contactEmail').fill('contacto@example.co.mz');
  await page.locator('#campaign').fill('Campanha de demonstração');
  await page.locator('#headline').fill('Título');
  await page.locator('#message').fill('Mensagem de demonstração.');
  await page.locator('#startDate').fill('2027-05-20');
  await page.locator('#endDate').fill('2027-05-10');
  await page.locator('#generateBtn').click();
  await expect(page.locator('#formMessage')).toContainText('data de fim');
  await expect(page.locator('#copyBtn')).toBeDisabled();
});

test('partner lab clearly discloses its demo-only limitations', async ({ page }) => {
  await page.goto('/parcerias.html');
  await expect(page.locator('body')).toContainText('Não publica anúncios');
  await expect(page.locator('body')).toContainText('não estima alcance');
  await expect(page.locator('body')).toContainText('equipa técnica do MOZ SALÕES');
  await expect(page.locator('a[href^="mailto:"]').first()).toBeAttached();
});

test('partner campaign lab resets the preview and generated brief', async ({ page }) => {
  await page.goto('/parcerias.html');
  await page.locator('#company').fill('Empresa Temporária');
  await page.locator('#headline').fill('Mensagem temporária');
  await expect(page.locator('#previewCompany')).toHaveText('Empresa Temporária');
  await page.locator('#resetBtn').click();
  await expect(page.locator('#company')).toHaveValue('');
  await expect(page.locator('#previewCompany')).toHaveText('Empresa / organização');
  await expect(page.locator('#copyBtn')).toBeDisabled();
});


test('partner campaign lab submits a real campaign request to the shared admin inbox', async ({ page }) => {
  await page.route('**/*supabase-js@2*', route => route.fulfill({
    status: 200,
    contentType: 'application/javascript',
    body: `window.supabase={createClient:()=>({from:table=>({insert:async payload=>{window.__campaignTable=table;window.__campaignPayload=payload;return {error:null};}})})};`
  }));
  await page.goto('/parcerias.html');
  await page.locator('#company').fill('Marca de Cosméticos');
  await page.locator('#contact').fill('Joana');
  await page.locator('#contactEmail').fill('joana@example.co.mz');
  await page.locator('#campaign').fill('Semana da Beleza');
  await page.locator('#headline').fill('Descobre a nova linha');
  await page.locator('#message').fill('Produtos para cuidar do cabelo e da pele.');
  await page.locator('input[name="province"][value="Maputo Cidade"]').check();
  await page.locator('#generateBtn').click();
  await expect(page.locator('#submitCampaignRequest')).toBeEnabled();
  await expect(page.locator('body')).toContainText('a proposta será registada na caixa administrativa para análise');
  await page.locator('#campaignConsent').check();
  await page.locator('#submitCampaignRequest').click();
  await expect(page.locator('#campaignSubmitStatus')).toContainText('Pedido de campanha recebido');
  const result = await page.evaluate(() => ({table:window.__campaignTable,payload:window.__campaignPayload}));
  expect(result.table).toBe('moz_partner_proposals');
  expect(result.payload.organization).toBe('Marca de Cosméticos');
  expect(result.payload.contact_email).toBe('joana@example.co.mz');
  expect(result.payload.interest_area).toContain('Campanha patrocinada');
  expect(result.payload.proposal).toContain('Semana da Beleza');
});

test('partner campaign request requires consent and invalidates stale briefs', async ({ page }) => {
  await page.route('**/*supabase-js@2*', route => route.fulfill({
    status: 200, contentType: 'application/javascript',
    body: `window.supabase={createClient:()=>({from:()=>({insert:async()=>({error:null})})})};`
  }));
  await page.goto('/parcerias.html');
  await page.locator('#company').fill('Empresa');
  await page.locator('#contact').fill('Contacto');
  await page.locator('#contactEmail').fill('contacto@example.org');
  await page.locator('#campaign').fill('Campanha teste');
  await page.locator('#headline').fill('Mensagem');
  await page.locator('#message').fill('Mensagem de teste para campanha.');
  await page.locator('#generateBtn').click();
  await page.locator('#submitCampaignRequest').click();
  await expect(page.locator('#campaignSubmitStatus')).toContainText('Confirma a autorização');
  await page.locator('#campaignConsent').check();
  await page.locator('#message').fill('Mensagem alterada.');
  await expect(page.locator('#submitCampaignRequest')).toBeDisabled();
});
