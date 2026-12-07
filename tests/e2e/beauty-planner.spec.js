const { test, expect } = require('@playwright/test');

test('personal beauty planner works without an account and exposes offline tools', async ({ page }) => {
  await page.goto('/meu-plano.html');
  await expect(page).toHaveTitle(/Meu Plano de Beleza/i);
  await expect(page.locator('#planName')).toBeVisible();
  await expect(page.locator('#tasks .task')).toHaveCount(2);
  await expect(page.locator('#sharePlan')).toBeVisible();
  await expect(page.locator('#exportPlan')).toBeVisible();
  await expect(page.locator('body')).toContainText('guarda o teu plano neste dispositivo');
});

test('planner updates its budget and persists custom services locally', async ({ page }) => {
  await page.goto('/meu-plano.html');
  await page.locator('#planBudget').fill('1000');
  await page.locator('#tasks .task').first().locator('input[type=number]').fill('450');
  await page.locator('#tasks .task').nth(1).locator('input[type=number]').fill('250');
  await expect(page.locator('#total')).toContainText('700');
  await expect(page.locator('#remaining')).toContainText('300');
  await page.locator('#addTask').click();
  await page.locator('#tasks .task').last().locator('input[type=text]').fill('Maquilhagem');
  await page.locator('#tasks .task').last().locator('input[type=number]').fill('200');
  await page.locator('#tasks .task').last().locator('input[type=checkbox]').check();
  await expect(page.locator('#doneCount')).toHaveText('1');
  await page.reload();
  await expect(page.locator('#tasks .task')).toHaveCount(3);
  await expect(page.locator('#tasks .task').last().locator('input[type=text]')).toHaveValue('Maquilhagem');
  await expect(page.locator('#doneCount')).toHaveText('1');
});

test('planner templates replace the task list and export/import controls are available', async ({ page }) => {
  await page.goto('/meu-plano.html');
  await page.getByRole('button', { name: /Casamento/ }).click();
  await expect(page.locator('#planName')).toHaveValue('Preparação para casamento');
  await expect(page.locator('#tasks .task')).toHaveCount(5);
  await expect(page.locator('#importPlan')).toBeVisible();
  await expect(page.locator('#printPlan')).toBeVisible();
  await expect(page.locator('#clearPlan')).toBeVisible();
});

test('planner is included in the offline shell and homepage navigation', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('a[href="./meu-plano.html"]')).toBeAttached();
  const response = await page.request.get('/sw.js');
  expect(response.ok()).toBeTruthy();
  const source = await response.text();
  expect(source).toContain("const CACHE_NAME='moz-saloes-shell-v29'");
  expect(source).toContain("'./meu-plano.html'");
  const sitemap = await page.request.get('/sitemap.xml');
  expect(await sitemap.text()).toContain('/meu-plano.html');
});
