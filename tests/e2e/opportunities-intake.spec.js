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

test('all 16 sponsor areas lead to a preselected, submit-ready proposal', async ({ page }) => {
  await page.route('**/*supabase-js@2*', route => route.fulfill({
    status: 200,
    contentType: 'application/javascript',
    body: `window.supabase={createClient:()=>({from:table=>({insert:async payload=>{window.__interestTable=table;window.__interestPayload=payload;return {error:null};}})})};`
  }));
  await page.goto('/oportunidades.html');
  await page.addStyleTag({ content: 'html{scroll-behavior:auto!important}*,*::before,*::after{scroll-behavior:auto!important;transition:none!important;animation:none!important}' });
  const buttons = page.locator('[data-sponsor-area]');
  await expect(buttons).toHaveCount(16);
  const areas = await buttons.evaluateAll(nodes => nodes.map(node => node.dataset.sponsorArea));
  expect(new Set(areas).size).toBe(16);
  for (let index = 0; index < areas.length; index++) {
    await buttons.nth(index).click();
    await expect(page.locator('#scope')).toHaveValue(areas[index]);
    await expect(page.locator('#proposal')).toHaveValue(new RegExp(areas[index]));
  }
  const chosenArea = 'Telecomunicações e acesso de baixo custo';
  await page.goto('/oportunidades.html');
  await page.addStyleTag({ content: 'html{scroll-behavior:auto!important}*,*::before,*::after{scroll-behavior:auto!important;transition:none!important;animation:none!important}' });
  await page.locator('[data-sponsor-area="Telecomunicações e acesso de baixo custo"]').click();
  await expect(page.locator('#scope')).toHaveValue(chosenArea);
  await expect(page.locator('#interestType')).toHaveValue('Patrocínio');
  await expect(page.locator('#proposal')).toHaveValue(new RegExp(chosenArea));
  await page.locator('#organization').fill('Operadora de Teste');
  await page.locator('#person').fill('Gestor de Parcerias');
  await page.locator('#email').fill('parcerias@example.co.mz');
  await page.locator('#sponsorRole').selectOption('Co-patrocinador');
  await page.locator('#interestConsent').check();
  await page.locator('#submitInterest').click();
  await expect(page.locator('#formStatus')).toContainText('Manifestação recebida e registada');
  const result = await page.evaluate(() => window.__interestPayload);
  expect(result.interest_area).toBe('Patrocínio');
  expect(result.proposal).toContain('Modelo de participação: Co-patrocinador');
  expect(result.contribution_type).toBe(chosenArea);
  expect(result.proposal).toContain(chosenArea);
});

test('opportunity page accurately explains direct submission to the admin inbox', async ({ page }) => {
  await page.goto('/oportunidades.html');
  await expect(page.locator('#contacto')).toContainText('manifestação é enviada para a caixa administrativa');
  await expect(page.locator('#patrocinar')).toContainText('várias organizações');
  await expect(page.locator('#sponsorRole')).toContainText('Co-patrocinador');
  await expect(page.locator('.form-intro')).toContainText('envie a manifestação directamente para análise');
  await expect(page.locator('#contacto')).not.toContainText('enviado apenas quando confirmar no seu email');
});

test('institutional partnership cards open the matching sponsor area in the proposal form', async ({ page }) => {
  await page.route('**/*supabase-js@2*', route => route.fulfill({status:200,contentType:'application/javascript',body:''}));
  await page.goto('/moz-parceiros.html');
  const links = page.locator('.sponsor-path');
  await expect(links).toHaveCount(9);
  const expected = [
    'Telecomunicações e acesso de baixo custo',
    'Escolas, academias e bolsas de formação',
    'Marcas de beleza, cabelo e cosmética',
    'Bancos e inclusão financeira',
    'Equipamentos, mobiliário e ferramentas profissionais',
    'ONG, fundações e cooperação para desenvolvimento',
    'Eventos, feiras e experiências de beleza',
    'Emprego, estágios e recrutamento',
    'Investimento e expansão'
  ];
  for (let index = 0; index < expected.length; index++) {
    await links.nth(index).click();
    await expect(page).toHaveURL(/oportunidades\.html\?area=/);
    await expect(page.locator('#scope')).toHaveValue(expected[index]);
    if (index < expected.length - 1) {
      await page.goto('/moz-parceiros.html');
    }
  }
});


test('every sponsor area can submit independently and repeated sponsors are not blocked', async ({ page }) => {
  await page.route('**/*supabase-js@2*', route => route.fulfill({
    status: 200,
    contentType: 'application/javascript',
    body: `window.__submissions=[];window.supabase={createClient:()=>({from:table=>({insert:async payload=>{window.__submissions.push({table,payload});return {error:null};}})})};`
  }));
  await page.goto('/oportunidades.html');
  await page.addStyleTag({ content: 'html{scroll-behavior:auto!important}*,*::before,*::after{scroll-behavior:auto!important;transition:none!important;animation:none!important}' });
  const buttons = page.locator('[data-sponsor-area]');
  const areas = await buttons.evaluateAll(nodes => nodes.map(node => node.dataset.sponsorArea));
  expect(areas).toHaveLength(16);
  expect(new Set(areas).size).toBe(16);

  for (let index = 0; index < areas.length; index++) {
    await buttons.nth(index).click();
    await page.locator('#organization').fill('Organização patrocinadora ' + (index + 1));
    await page.locator('#person').fill('Responsável de Parcerias');
    await page.locator('#email').fill('parcerias' + (index + 1) + '@example.co.mz');
    await page.locator('#sponsorRole').selectOption('Co-patrocinador');
    await page.locator('#interestConsent').check();
    await page.locator('#submitInterest').click();
    await expect(page.locator('#formStatus')).toContainText('Manifestação recebida e registada');
    const saved = await page.evaluate(() => window.__submissions.at(-1));
    expect(saved.table).toBe('moz_partner_proposals');
    expect(saved.payload.organization).toBe('Organização patrocinadora ' + (index + 1));
    expect(saved.payload.interest_area).toBe('Patrocínio');
    expect(saved.payload.contribution_type).toBe(areas[index]);
    expect(saved.payload.proposal).toContain(areas[index]);
    expect(saved.payload.proposal).toContain('Co-patrocinador');
    await page.locator('#interestForm').evaluate(form => form.reset());
  }

  // Two independent organisations may approach the same area; no exclusivity is implied.
  for (const organization of ['Marca A', 'Marca B']) {
    await buttons.nth(3).click();
    await page.locator('#organization').fill(organization);
    await page.locator('#person').fill('Contacto de ' + organization);
    await page.locator('#email').fill(organization.replace(' ', '').toLowerCase() + '@example.co.mz');
    await page.locator('#interestConsent').check();
    await page.locator('#submitInterest').click();
    await expect(page.locator('#formStatus')).toContainText('Manifestação recebida e registada');
    await page.locator('#interestForm').evaluate(form => form.reset());
  }
  const submissions = await page.evaluate(() => window.__submissions);
  expect(submissions).toHaveLength(18);
  expect(submissions.slice(-2).map(item => item.payload.organization)).toEqual(['Marca A', 'Marca B']);
  expect(submissions.slice(-2).every(item => item.payload.contribution_type === areas[3])).toBe(true);
});
