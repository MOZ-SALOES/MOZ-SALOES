const { test, expect } = require('@playwright/test');

test('ecosystem hub presents distinct commercial and strategic collaboration paths', async ({ page }) => {
  await page.goto('/ecossistema.html');
  await expect(page).toHaveTitle(/Ecossistema MOZ SALÕES/i);
  await expect(page.locator('h1')).toContainText('Uma plataforma');
  await expect(page.locator('body')).toContainText('Activação de marca e experiências');
  await expect(page.locator('body')).toContainText('Desenvolvimento e integração');
  await expect(page.locator('body')).toContainText('Investimento, integração ou aquisição');
  await expect(page.locator('body')).toContainText('Não se vendem listas de clientes');
  await expect(page.locator('a[href="./saloes-parceiros.html"]')).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('link', { name: 'Desenvolvedores' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Iniciar conversa estratégica' })).toHaveAttribute('href', /mailto:mozdigitalmarket@gmail.com/);
});

test('institutional technology page explains cooperation without exposing repository access', async ({ page }) => {
  await page.goto('/desenvolvedores.html');
  await expect(page).toHaveTitle(/Cooperação Tecnológica/i);
  await expect(page.locator('h1')).toContainText('Tecnologia e cooperação');
  await expect(page.locator('body')).toContainText('segurança, acessibilidade, integração e capacitação');
  const proposalLinks = page.locator('a[href="./moz-parceiros.html#proposta"]');
  await expect(proposalLinks).toHaveCount(2);
  await expect(proposalLinks.nth(0)).toBeVisible();
  await expect(proposalLinks.nth(1)).toBeVisible();
  await expect(page.locator('a[href*="github.com"]')).toHaveCount(0);
  await expect(page.locator('#desafios-tecnicos')).toHaveCount(0);
});

test('homepage exposes ecosystem and developer portals through the tools menu and journey guide', async ({ page }) => {
  await page.goto('/');
  await page.locator('#enterMozSite').click();
  await expect(page.locator('#mozIntro')).toBeHidden();
  await page.locator('#mozToolsMenu > summary').click();
  await expect(page.locator('#mozToolsMenu a[href="./ecossistema.html"]')).toBeVisible();
  await expect(page.locator('#mozToolsMenu a[href="./desenvolvedores.html"]')).toHaveCount(0);
  await expect(page.locator('#mozToolsMenu a[href="./moz-laboratorio.html"]')).toHaveCount(0);
});

test('ecosystem pages are included in the PWA shell cache', async ({ page }) => {
  await page.goto('/');
  const response = await page.request.get('/sw.js');
  expect(response.ok()).toBeTruthy();
  const worker = await response.text();
  expect(worker).toContain('moz-saloes-shell-v41');
  expect(worker).toContain('./saloes-parceiros.html');
  expect(worker).toContain('./gestao-salao.html');
  expect(worker).toContain('./fidelizacao.html');
  expect(worker).toContain('./academia.html');
  expect(worker).toContain('./gestao-salao.html');
  expect(worker).toContain('./ecossistema.html');
  expect(worker).toContain('./desenvolvedores.html');
  expect(worker).toContain('./oportunidades.html');
});

test('sponsor and buyer opportunity portal presents concrete paths and a transparent contact flow', async ({ page }) => {
  await page.goto('/oportunidades.html');
  await expect(page).toHaveTitle(/Patrocinar, investir ou adquirir/i);
  await expect(page.locator('h1')).toContainText('beleza digital em Moçambique');
  await expect(page.locator('#produto')).toContainText('Directório e descoberta');
  await expect(page.locator('#produto')).toContainText('Laboratório de campanhas');
  await expect(page.locator('#patrocinar')).toContainText('Parceiro âncora');
  await expect(page.locator('#patrocinar')).toContainText('Parceiro de conectividade');
  await expect(page.locator('#compradores')).toContainText('Aquisição do projecto ou de activos');
  await expect(page.locator('#dossier')).toContainText('Métricas verificáveis');
  await expect(page.locator('#interestForm')).toBeVisible();
  await expect(page.locator('#organization')).toHaveAttribute('required', '');
  await expect(page.locator('#email')).toHaveAttribute('type', 'email');
  await expect(page.locator('#interestType')).toContainText('Demonstração e due diligence');
  await expect(page.locator('body')).toContainText('Não vendemos listas de utilizadores');
  const source = await page.locator('script').textContent();
  expect(source).toContain('mailto:mozdigitalmarket@gmail.com');
  expect(source).not.toContain('fetch(');
});

test('homepage and ecosystem pages expose the sponsor and buyer portal through their available navigation', async ({ page }) => {
  await page.goto('/');
  await page.locator('#enterMozSite').click();
  await expect(page.locator('#mozIntro')).toBeHidden();
  await page.locator('#mozToolsMenu > summary').click();
  await expect(page.locator('#mozToolsMenu a[href="./oportunidades.html"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#mozToolsMenu')).not.toHaveAttribute('open', '');
  await page.locator('#mozPartnersDrawer > summary').evaluate(el => el.scrollIntoView({ block: 'center' }));
  await page.locator('#mozPartnersDrawer > summary').click();
  await expect(page.locator('#mozPartners a[href="./oportunidades.html"]')).toBeVisible();
  await page.goto('/ecossistema.html');
  await expect(page.locator('nav a[href="./oportunidades.html"]')).toBeVisible();
});


test('anchor salon programme links to working tools and discloses current limitations', async ({ page }) => {
  await page.goto('/saloes-parceiros.html');
  await expect(page).toHaveTitle(/Programa de Salões Parceiros/i);
  await expect(page.locator('h1')).toContainText('grandes salões');
  await expect(page.locator('body')).toContainText('Gestão de equipa');
  await expect(page.locator('body')).toContainText('Agenda e capacidade');
  await expect(page.locator('body')).toContainText('Não é uma funcionalidade empresarial já lançada');
  await expect(page.locator('a[href="./gestao-salao.html"]')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Manifestar interesse' })).toHaveAttribute('href', /mailto:mozdigitalmarket@gmail.com/);

  await page.goto('/gestao-salao.html');
  await expect(page).toHaveTitle(/Gestão prática do salão/i);
  await expect(page.locator('#capacityResult')).toContainText('atendimentos/dia');
  await expect(page.locator('#stockResult')).toContainText('unidades a repor');
  await expect(page.locator('#breakEvenResult')).toContainText('serviços/mês');
  await page.locator('#staffName').fill('Profissional de teste');
  await page.locator('#addStaff').click();
  await expect(page.locator('#teamList')).toContainText('Profissional de teste');
  await page.locator('#exportTeam').click();

  await page.goto('/desenvolvedores.html');
  await expect(page.locator('body')).toContainText('Tecnologia e cooperação para fortalecer o sector.');
  await expect(page.locator('a[href*="github.com"]')).toHaveCount(0);
  await page.goto('/fidelizacao.html');
  await expect(page).toHaveTitle(/Fidelização de clientes/i);
  await page.locator('#customerCode').fill('CLIENTE-TESTE');
  await page.locator('#addCustomer').click();
  await expect(page.locator('#customerList')).toContainText('CLIENTE-TESTE');
  await page.locator('.person button').filter({hasText:'Registar visita'}).click();
  await expect(page.locator('.person')).toContainText('1 / 5 visitas');
  await page.locator('#export').click();
  await page.goto('/academia.html');
  await expect(page).toHaveTitle(/Academia da Beleza/i);
  await expect(page.locator('body')).toContainText('Higiene e organização do espaço');
  await page.locator('article.card').filter({hasText:'Atendimento e experiência do cliente'}).locator('input[type=radio]').nth(1).check();
  await page.locator('article.card').filter({hasText:'Atendimento e experiência do cliente'}).getByRole('button',{name:'Verificar resposta'}).click();
  await expect(page.locator('#progressText')).toContainText('1 de 5 módulos concluídos');
  await page.goto('/desenvolvedores.html');
  const collaborationSection = page.locator('.section').filter({ has: page.getByRole('heading', { name: 'Áreas de colaboração' }) });
  await expect(collaborationSection).toContainText('Áreas de colaboração');
  await expect(collaborationSection).toContainText('Segurança e privacidade');
});


test('MOZ Parcerias portal presents institutional opportunities and a secure proposal flow', async ({ page }) => {
  await page.goto('/moz-parceiros.html');
  await expect(page).toHaveTitle(/MOZ PARCERIAS & INVESTIMENTO/i);
  await expect(page.locator('h1')).toContainText('Parcerias que transformam oportunidades');
  await expect(page.locator('#oportunidades')).toContainText('Conectividade e inclusão digital');
  await expect(page.locator('#oportunidades')).toContainText('Investimento e parceria estratégica');
  await expect(page.locator('#impacto')).toContainText('MOZ IMPACTO');
  await expect(page.locator('#proposalForm')).toBeVisible();
  await expect(page.locator('#organization')).toHaveAttribute('required', '');
  await expect(page.locator('#contactEmail')).toHaveAttribute('type', 'email');
  await expect(page.locator('#consent')).toHaveAttribute('required', '');
  await expect(page.locator('body')).toContainText('Só são apresentados publicamente projectos aprovados');
  await expect(page.locator('a[href="./moz-impacto.html"]').first()).toBeVisible();
  await expect(page.locator('#adminDashboard')).toBeHidden();
  const source = await page.locator('script:not([src])').textContent();
  expect(source).toContain('moz_partner_proposals');
  expect(source).toContain('profiles');
});

test('MOZ Parceiros is linked from the ecosystem and included in the offline shell and sitemap', async ({ page }) => {
  await page.goto('/ecossistema.html');
  await expect(page.locator('nav a[href="./moz-parceiros.html"]')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Conhecer o MOZ Parceiros' })).toBeVisible();
  const worker = await (await page.request.get('/sw.js')).text();
  expect(worker).toContain("moz-saloes-shell-v41");
  expect(worker).toContain("'./moz-parceiros.html'");
  const sitemap = await (await page.request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('/moz-parceiros.html');
});
