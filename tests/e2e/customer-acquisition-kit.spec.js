const { test, expect } = require('@playwright/test');

test('customer acquisition kit is discoverable and included in offline shell and sitemap', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('a[href="./kit-captacao-clientes.html"]')).toBeAttached();
  const hub = await page.request.get('/ferramentas-profissionais.html');
  expect(await hub.text()).toContain('Kit para atrair clientes');
  const worker = await (await page.request.get('/sw.js')).text();
  expect(worker).toContain("moz-saloes-shell-v38");
  expect(worker).toContain("'./kit-captacao-clientes.html'");
  const sitemap = await (await page.request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('/kit-captacao-clientes.html');
});

test('campaign generator creates editable promotional copy with supplied facts', async ({ page }) => {
  await page.goto('/kit-captacao-clientes.html');
  await page.locator('#salon').fill('Studio Ana');
  await page.locator('#service').fill('Tranças knotless');
  await page.locator('#price').fill('850');
  await page.locator('#location').fill('Matola, Fomento');
  await page.locator('#makeCampaign').click();
  await expect(page.locator('#campaignOutput')).toHaveValue(/Studio Ana/);
  await expect(page.locator('#campaignOutput')).toHaveValue(/Tranças knotless/);
  await expect(page.locator('#campaignOutput')).toHaveValue(/850/);
  await expect(page.locator('#campaignOutput')).toHaveValue(/Matola/);
});

test('WhatsApp link builder encodes message and rejects invalid phone numbers', async ({ page }) => {
  await page.goto('/kit-captacao-clientes.html');
  await page.locator('#makeWhatsapp').click();
  await expect(page.locator('#waStatus')).toContainText('número válido');
  await page.locator('#phone').fill('258 84 123 4567');
  await page.locator('#waMessage').fill('Olá, quero marcar um atendimento');
  await page.locator('#makeWhatsapp').click();
  await expect(page.locator('#waOutput')).toHaveValue(/https:\/\/wa\.me\/258841234567/);
  await expect(page.locator('#waOutput')).toHaveValue(/text=/);
});

test('weekly promotion tasks and profile checklist persist locally', async ({ page }) => {
  await page.goto('/kit-captacao-clientes.html');
  await page.evaluate(() => { localStorage.clear(); });
  await page.reload();
  await page.locator('#taskInput').fill('Publicar fotos de trabalhos');
  await page.locator('#addTask').click();
  await expect(page.locator('#taskList')).toContainText('Publicar fotos de trabalhos');
  await page.locator('#taskList input[type="checkbox"]').check();
  await expect(page.locator('#taskSummary')).toContainText('1 de 1');
  await page.locator('[data-check="photo"]').check();
  await expect(page.locator('#checkSummary')).toContainText('1 de 7');
  await page.reload();
  await expect(page.locator('#taskSummary')).toContainText('1 de 1');
  await expect(page.locator('[data-check="photo"]')).toBeChecked();
});
