const { test, expect } = require('@playwright/test');

test('daily cashbook records income and expenses locally and calculates the day balance', async ({ page }) => {
  await page.goto('/gestao-salao.html');
  await page.evaluate(() => {
    Object.keys(localStorage).filter(key => key.startsWith('moz-saloes-cashbook-v1:')).forEach(key => localStorage.removeItem(key));
  });
  await page.reload();

  await page.locator('#cashType').selectOption('entrada');
  await page.locator('#cashAmount').fill('850');
  await page.locator('#cashNote').fill('Serviços do dia');
  await page.locator('#cashForm button[type="submit"]').click();
  await expect(page.locator('#cashSummary')).toContainText('850,00 MT');

  await page.locator('#cashType').selectOption('saida');
  await page.locator('#cashAmount').fill('200');
  await page.locator('#cashCategory').selectOption('Água e energia');
  await page.locator('#cashNote').fill('Compra de água');
  await page.locator('#cashForm button[type="submit"]').click();
  await expect(page.locator('#cashSummary')).toContainText('Saldo do dia: 650,00 MT');
  await expect(page.locator('#cashSummary')).toContainText('Entradas: 850,00 MT');
  await expect(page.locator('#cashSummary')).toContainText('Despesas: 200,00 MT');
  await expect(page.locator('#cashList .team-item')).toHaveCount(2);

  await page.reload();
  await expect(page.locator('#cashList .team-item')).toHaveCount(2);
  const downloadPromise = page.waitForEvent('download');
  await page.locator('#cashExport').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('moz-saloes-caixa-diaria.csv');
});

test('continuity checklist persists and creates a customer notice without auto-sending', async ({ page }) => {
  await page.goto('/gestao-salao.html');
  await page.locator('[data-plan-check="water"]').check();
  await page.locator('#outageType').selectOption('corte de energia');
  await page.locator('#outageWhen').fill('Hoje às 15h');
  await page.locator('#outageGenerate').click();
  await expect(page.locator('#outageMessage')).toContainText('corte de energia');
  await expect(page.locator('#outageMessage')).toContainText('Hoje às 15h');
  await expect(page.locator('#outageMessage')).toContainText('combinar um novo horário');
  await expect(page.locator('#outageCopy')).toBeVisible();

  await page.reload();
  await expect(page.locator('[data-plan-check="water"]')).toBeChecked();
  await expect(page.locator('#outageMessage')).toBeEmpty();
});

test('daily operation tools remain usable on a narrow mobile screen', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/gestao-salao.html');
  await expect(page.locator('#cashForm')).toBeVisible();
  await expect(page.locator('#continuityChecklist')).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth
  }));
  expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.client);
});
