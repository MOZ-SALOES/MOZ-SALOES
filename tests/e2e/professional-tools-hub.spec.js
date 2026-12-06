const { test, expect } = require('@playwright/test');

test('professional tools hub is linked from the main professional menu and cached offline', async ({ page }) => {
  await page.goto('/');
  await page.locator('#enterMozSite').click();
  await expect(page.locator('#mozIntro')).toBeHidden();
  await page.locator('#mozToolsMenu > summary').click();
  await expect(page.locator('#mozToolsMenu a[href="./ferramentas-profissionais.html"]')).toBeVisible();
  const homepage = await page.request.get('/');
  expect(await homepage.text()).toContain('href="./ferramentas-profissionais.html">Abrir ferramentas profissionais</a>');
  await page.goto('/ferramentas-profissionais.html');
  await expect(page).toHaveTitle(/Central de Ferramentas Profissionais/i);
  await expect(page.locator('a[href="./moz-divulga.html"]')).toBeVisible();
  const worker = await (await page.request.get('/sw.js')).text();
  expect(worker).toContain('moz-saloes-shell-v29');
  expect(worker).toContain("'./ferramentas-profissionais.html'");
  expect(worker).toContain("'./moz-mercado.html'");
  expect(page.locator('a[href="./moz-mercado.html"]')).toBeAttached();
  const sitemap = await (await page.request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('/ferramentas-profissionais.html');
});

test('commission, stock and appointment capacity calculators return useful results', async ({ page }) => {
  await page.goto('/ferramentas-profissionais.html');
  await page.locator('#amount').fill('1000');
  await page.locator('#rate').fill('40');
  await page.locator('#count').fill('3');
  await page.locator('#serviceName').fill('Tranças');
  await page.locator('#commissionCalc').click();
  await expect(page.locator('#commissionResult')).toContainText(/1\s?200,00 MT/);
  await expect(page.locator('#commissionResult')).toContainText(/1\s?800,00 MT/);

  await page.locator('#stockNow').fill('2');
  await page.locator('#stockUse').fill('7');
  await page.locator('#stockDays').fill('7');
  await page.locator('#stockSafety').fill('3');
  await page.locator('#stockCalc').click();
  await expect(page.locator('#stockResult')).toContainText('10 un.');

  await page.locator('#start').fill('08:00');
  await page.locator('#end').fill('17:00');
  await page.locator('#pause').fill('60');
  await page.locator('#duration').fill('90');
  await page.locator('#agendaCalc').click();
  await expect(page.locator('#agendaResult')).toContainText('5');
});

test('message helper and service menu can be generated and copied as editable text', async ({ page }) => {
  await page.goto('/ferramentas-profissionais.html');
  await page.locator('#brand').fill('Studio Ana');
  await page.locator('#client').fill('Maria');
  await page.locator('#service').fill('Manicure');
  await page.locator('#detail').fill('Sábado às 10h · 500 MT');
  await page.locator('#messageType').selectOption('confirm');
  await page.locator('#messageGenerate').click();
  await expect(page.locator('#messageOutput')).toHaveValue(/Studio Ana/);
  await expect(page.locator('#messageOutput')).toHaveValue(/Maria/);

  await page.locator('#menuBrand').fill('Studio Ana');
  await page.locator('#s1').fill('Manicure');
  await page.locator('#p1').fill('350');
  await page.locator('#menuGenerate').click();
  await expect(page.locator('#menuOutput')).toHaveValue(/Manicure/);
  await expect(page.locator('#menuOutput')).toHaveValue(/350,00 MT/);
});

test('weekly task planner saves, completes and clears tasks locally', async ({ page }) => {
  await page.goto('/ferramentas-profissionais.html');
  await page.evaluate(() => localStorage.removeItem('moz-saloes-professional-week-v1:guest'));
  await page.reload();
  await page.locator('#taskInput').fill('Publicar campanha');
  await page.locator('#taskAdd').click();
  await expect(page.locator('#taskList')).toContainText('Publicar campanha');
  await page.locator('#taskList input[type="checkbox"]').check();
  await expect(page.locator('#taskList')).toContainText('1 de 1 tarefas concluídas');
  await page.locator('#taskClear').click();
  await expect(page.locator('#taskList')).toContainText('Ainda não adicionaste tarefas');
});

test('weekly task planner keeps tasks separated between signed-in accounts', async ({ page }) => {
  await page.goto('/ferramentas-profissionais.html');
  const accountA = '11111111-1111-4111-8111-111111111111';
  const accountB = '22222222-2222-4222-8222-222222222222';
  const setAccount = id => page.evaluate(id => localStorage.setItem('sb-wxwbxvvjsgmsrukdfmzq-auth-token', JSON.stringify({ user: { id } })), id);
  await setAccount(accountA);
  await page.reload();
  await page.locator('#taskInput').fill('Tarefa privada A');
  await page.locator('#taskAdd').click();
  await setAccount(accountB);
  await page.reload();
  await expect(page.locator('#taskList')).toContainText('Ainda não adicionaste tarefas');
  await setAccount(accountA);
  await page.reload();
  await expect(page.locator('#taskList')).toContainText('Tarefa privada A');
});
