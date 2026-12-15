const { test, expect } = require('@playwright/test');

test('investment and acquisition interest is stored in the shared partnership inbox', async ({ page }) => {
  await page.route('**/*supabase-js@2*', route => route.fulfill({
    status: 200,
    contentType: 'application/javascript',
    body: `window.supabase={createClient:()=>({from:table=>({insert:async payload=>{window.__interestTable=table;window.__interestPayload=payload;return {error:null};}})})};`
  }));
  await page.goto('/oportunidades.html');
  await page.locator('#interestType').selectOption('Aquisição ou compra');
  await page.locator('#organization').fill('Grupo Investidor');
  await page.locator('#person').fill('Responsável de investimento');
  await page.locator('#email').fill('investimento@example.co.mz');
  await page.locator('#phone').fill('+258 841234567');
  await page.locator('#scope').selectOption('Licenciamento ou aquisição de activos');
  await page.locator('#proposal').fill('Pretendemos conhecer os activos digitais, a arquitectura e as opções de aquisição ou licenciamento.');
  await page.locator('#interestConsent').check();
  await page.locator('#submitInterest').click();
  await expect(page.locator('#formStatus')).toContainText('Manifestação recebida e registada');
  const result = await page.evaluate(() => ({table:window.__interestTable,payload:window.__interestPayload}));
  expect(result.table).toBe('moz_partner_proposals');
  expect(result.payload.organization).toBe('Grupo Investidor');
  expect(result.payload.organization_type).toContain('potencial comprador');
  expect(result.payload.contact_email).toBe('investimento@example.co.mz');
  expect(result.payload.interest_area).toBe('Aquisição ou compra');
  expect(result.payload.proposal).toContain('arquitectura');
});

test('investment interest requires consent and provides an email fallback if the secure service is unavailable', async ({ page }) => {
  await page.route('**/*supabase-js@2*', route => route.fulfill({status:200,contentType:'application/javascript',body:''}));
  await page.goto('/oportunidades.html');
  await page.locator('#organization').fill('Empresa');
  await page.locator('#person').fill('Contacto');
  await page.locator('#email').fill('contacto@example.org');
  await page.locator('#proposal').fill('Queremos avaliar uma parceria tecnológica com o MOZ SALÕES.');
  await page.locator('#submitInterest').click();
  await expect(page.locator('#formStatus')).toContainText('Confirma a autorização');
  await page.locator('#interestConsent').check();
  await page.locator('#submitInterest').click();
  await expect(page.locator('#formStatus')).toContainText('ligação segura está indisponível');
  await expect(page.locator('#interestEmailFallback')).toBeVisible();
  await expect(page.locator('#interestEmailFallback')).toHaveAttribute('href', /mailto:mozdigitalmarket@gmail.com\?subject=/);
});
