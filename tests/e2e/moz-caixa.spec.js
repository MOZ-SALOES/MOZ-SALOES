const { test, expect } = require('@playwright/test');

test('MOZ CAIXA is linked, indexed and cached by the PWA', async ({ page }) => {
  await page.goto('/ferramentas-profissionais.html');
  await expect(page.locator('a[href="./moz-caixa.html"]')).toBeVisible();
  await page.goto('/moz-caixa.html');
  await expect(page).toHaveTitle(/MOZ CAIXA/i);
  await expect(page.locator('#entryForm')).toBeVisible();
  const worker = await (await page.request.get('/sw.js')).text();
  expect(worker).toContain("'./moz-caixa.html'");
  expect(worker).toContain('moz-saloes-shell-v40');
  const sitemap = await (await page.request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('/moz-caixa.html');
});

test('cashbook validates, records and calculates income, expenses and cash balance', async ({ page }) => {
  await page.goto('/moz-caixa.html');
  await page.evaluate(() => { localStorage.removeItem('moz-caixa-entries-v1'); localStorage.removeItem('moz-caixa-closes-v1'); });
  await page.reload();
  await page.locator('#calculateClose').click();
  await expect(page.locator('#closeResult')).toContainText('Preenche a data');
  await expect(page.locator('#saveClose')).toBeDisabled();
  await page.locator('#entryAmount').fill('850');
  await page.locator('#entryCategory').selectOption('Serviços');
  await page.locator('#entryMethod').selectOption('cash');
  await page.locator('#entryReference').fill('Atendimento de tranças');
  await page.locator('#entryForm button[type="submit"]').click();
  await expect(page.locator('#totalIncome')).toContainText('850');
  await page.locator('#entryType').selectOption('expense');
  await page.locator('#entryAmount').fill('100');
  await page.locator('#entryCategory').selectOption('Produtos e materiais');
  await page.locator('#entryForm button[type="submit"]').click();
  await expect(page.locator('#totalExpense')).toContainText('100');
  await expect(page.locator('#netTotal')).toContainText('750');
  await expect(page.locator('#cashBalance')).toContainText('750');
  await expect(page.locator('#entryList')).toContainText('Atendimento de tranças');
});

test('mobile wallet receipts do not inflate physical cash and daily close is persisted', async ({ page }) => {
  await page.goto('/moz-caixa.html');
  await page.evaluate(() => { localStorage.removeItem('moz-caixa-entries-v1'); localStorage.removeItem('moz-caixa-closes-v1'); });
  await page.reload();
  await page.locator('#entryAmount').fill('500');
  await page.locator('#entryMethod').selectOption('mpesa');
  await page.locator('#entryForm button[type="submit"]').click();
  await page.locator('#entryAmount').fill('200');
  await page.locator('#entryMethod').selectOption('cash');
  await page.locator('#entryForm button[type="submit"]').click();
  await expect(page.locator('#totalIncome')).toContainText('700');
  await expect(page.locator('#cashBalance')).toContainText('200');
  await page.locator('#openingCash').fill('50');
  await page.locator('#countedCash').fill('240');
  await page.locator('#calculateClose').click();
  await expect(page.locator('#closeResult')).toContainText('250,00 MT');
  await expect(page.locator('#closeResult')).toContainText('-10,00 MT');
  await page.locator('#saveClose').click();
  await expect(page.locator('#closeHistory')).toContainText('240,00 MT');
  await page.reload();
  await expect(page.locator('#closeHistory')).toContainText('240,00 MT');
  await expect(page.locator('#cashBalance')).toContainText('200');
});

test('cashbook exports movements as CSV and supports editing and deletion', async ({ page }) => {
  await page.goto('/moz-caixa.html');
  await page.evaluate(() => localStorage.removeItem('moz-caixa-entries-v1'));
  await page.reload();
  await page.locator('#entryAmount').fill('350');
  await page.locator('#entryForm button[type="submit"]').click();
  await page.locator('.edit').click();
  await page.locator('#entryAmount').fill('400');
  await page.locator('#entryForm button[type="submit"]').click();
  await expect(page.locator('#totalIncome')).toContainText('400');
  const downloadPromise = page.waitForEvent('download');
  await page.locator('#exportCsv').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/moz-caixa-movimentos-.*\.csv/);
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#clearEntries').click();
  await expect(page.locator('#entryList')).toContainText('Não há movimentos');
});

test('MOZ CAIXA fits narrow mobile screens without horizontal page overflow', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/moz-caixa.html');
  const dimensions = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
  expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.client);
  await expect(page.locator('#entryForm')).toBeVisible();
  await expect(page.locator('#calculateClose')).toBeVisible();
});
