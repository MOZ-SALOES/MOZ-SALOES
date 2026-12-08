const { test, expect } = require('@playwright/test');

test('MOZ REDE DE CLIENTES is linked, indexed and available offline', async ({ page }) => {
  await page.goto('/ferramentas-profissionais.html');
  await expect(page.locator('a[href="./moz-rede-clientes.html"]')).toContainText('MOZ REDE DE CLIENTES');
  const sw = await page.request.get('/sw.js');
  const worker = await sw.text();
  expect(worker).toContain('moz-saloes-shell-v38');
  expect(worker).toContain("'./moz-rede-clientes.html'");
  const sitemap = await page.request.get('/sitemap.xml');
  expect(await sitemap.text()).toContain('/moz-rede-clientes.html');
  await page.goto('/moz-rede-clientes.html');
  await expect(page).toHaveTitle(/MOZ REDE DE CLIENTES/i);
  await expect(page.locator('#leadForm')).toBeVisible();
});

test('MOZ REDE DE CLIENTES tracks business partners and generates a WhatsApp proposal', async ({ page }) => {
  await page.goto('/moz-rede-clientes.html');
  await page.locator('#business').fill('Hotel Exemplo Matola');
  await page.locator('#segment').selectOption('Hotel / alojamento');
  await page.locator('#area').fill('Matola');
  await page.locator('#contact').fill('258841234567');
  await page.locator('#offer').selectOption('Serviços para hóspedes');
  await page.locator('#detail').fill('Tranças, manicure e maquilhagem por marcação');
  await page.locator('#saveLead').click();
  await expect(page.locator('#leadList')).toContainText('Hotel Exemplo Matola');
  await expect(page.locator('#total')).toHaveText('1');
  await page.locator('#messagePartner').selectOption({label:'Hotel Exemplo Matola'});
  await page.locator('#salonName').fill('Studio Matola');
  await page.locator('#generateMessage').click();
  await expect(page.locator('#messageOutput')).toContainText('Hotel Exemplo Matola');
  await expect(page.locator('#messageOutput')).toContainText('Serviços para hóspedes');
  await page.evaluate(() => { window.__openedMozUrl=''; window.open=url=>{window.__openedMozUrl=String(url)}; });
  await page.locator('#openMessage').click();
  await expect.poll(()=>page.evaluate(()=>window.__openedMozUrl)).toContain('https://wa.me/258841234567?text=');
});

test('MOZ REDE DE CLIENTES edits referrals, filters and persists locally on mobile', async ({ page }) => {
  await page.setViewportSize({width:360,height:780});
  await page.goto('/moz-rede-clientes.html');
  await page.locator('#business').fill('Boutique Noivas');
  await page.locator('#segment').selectOption('Boutique / loja de noivas');
  await page.locator('#offer').selectOption('Pacote para casamentos e cerimónias');
  await page.locator('#leads').fill('4');
  await page.locator('#saveLead').click();
  await expect(page.locator('#referrals')).toHaveText('4');
  await page.locator('#leadList button').filter({hasText:'Editar'}).click();
  await page.locator('#status').selectOption('Parceria acordada');
  await page.locator('#saveLead').click();
  await expect(page.locator('#agreements')).toHaveText('1');
  await page.locator('#search').fill('Boutique');
  await expect(page.locator('#leadList')).toContainText('Boutique Noivas');
  const stored=await page.evaluate(()=>Object.entries(localStorage).filter(([k])=>k.startsWith('moz-saloes-business-leads-v1:')).map(([,v])=>v).join(' '));
  expect(stored).toContain('Boutique Noivas');
  await page.reload();
  await expect(page.locator('#leadList')).toContainText('Boutique Noivas');
});
