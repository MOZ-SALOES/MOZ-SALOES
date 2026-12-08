const { test, expect } = require('@playwright/test');

test('MOZ CRESCE is discoverable, indexed and cached for offline use', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('a[href="./moz-cresce.html"]')).toBeAttached();
  await page.goto('/ferramentas-profissionais.html');
  await expect(page.locator('a[href="./moz-cresce.html"]')).toBeVisible();
  await page.goto('/moz-cresce.html');
  await expect(page).toHaveTitle(/MOZ CRESCE/i);
  await expect(page.locator('#generate')).toBeVisible();
  const worker = await (await page.request.get('/sw.js')).text();
  expect(worker).toContain("'./moz-cresce.html'");
  expect(worker).toContain('moz-saloes-shell-v33');
  const sitemap = await (await page.request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('/moz-cresce.html');
});

test('MOZ CRESCE generates editable multi-channel content from supplied facts', async ({ page }) => {
  await page.goto('/moz-cresce.html');
  await page.locator('#salon').fill('Studio Ana');
  await page.locator('#service').fill('Tranças knotless');
  await page.locator('#price').fill('850');
  await page.locator('#place').fill('Matola, Fomento');
  await page.locator('#availability').fill('Sábado às 9h');
  await page.locator('#contact').fill('WhatsApp 84 123 4567');
  await page.locator('#generate').click();
  await expect(page.locator('#outputs')).toContainText('WhatsApp · mensagem directa');
  await expect(page.locator('#asset-0')).toHaveValue(/Studio Ana/);
  await expect(page.locator('#asset-0')).toHaveValue(/Tranças knotless/);
  await expect(page.locator('#asset-0')).toHaveValue(/850/);
  await expect(page.locator('#asset-1')).toHaveValue(/Matola/);
  await expect(page.locator('#asset-2')).toHaveValue(/STORY 3/);
});

test('campaign tracker validates funnel totals, persists locally and exports CSV', async ({ page }) => {
  await page.goto('/moz-cresce.html');
  await page.evaluate(() => localStorage.removeItem('moz-cresce-campaign-results-v1'));
  await page.reload();
  await page.locator('#trackName').fill('Campanha sábado');
  await page.locator('#sent').fill('100');
  await page.locator('#leads').fill('12');
  await page.locator('#bookings').fill('8');
  await page.locator('#visits').fill('6');
  await page.locator('#saveCampaign').click();
  await expect(page.locator('#campaignList')).toContainText('Campanha sábado');
  await expect(page.locator('#campaignList')).toContainText('12');
  await page.reload();
  await expect(page.locator('#campaignList')).toContainText('Campanha sábado');
  await page.locator('#exportCsv').click();
  await expect(page.locator('#trackerStatus')).toContainText('CSV preparado');
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#clearCampaigns').click();
  await expect(page.locator('#campaignList')).toContainText('Ainda não há resultados');
});
