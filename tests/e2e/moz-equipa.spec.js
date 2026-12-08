const { test, expect } = require('@playwright/test');

test('MOZ EQUIPA is discoverable and included in SEO and offline shell', async ({ page }) => {
  await page.goto('/');
  await page.locator('#enterMozSite').click();
  await expect(page.locator('#mozIntro')).toBeHidden();
  await page.locator('#mozToolsMenu > summary').click();
  await expect(page.locator('#mozToolsMenu a[href="./moz-equipa.html"]')).toBeVisible();

  await page.goto('/ferramentas-profissionais.html');
  await expect(page.locator('a[href="./moz-equipa.html"]')).toContainText('MOZ EQUIPA');
  const sw = await page.request.get('/sw.js');
  const worker = await sw.text();
  expect(worker).toContain('moz-saloes-shell-v37');
  expect(worker).toContain("'./moz-equipa.html'");
  const sitemap = await page.request.get('/sitemap.xml');
  expect(await sitemap.text()).toContain('/moz-equipa.html');
});

test('MOZ EQUIPA creates, edits, persists and removes a professional shift', async ({ page }) => {
  await page.goto('/moz-equipa.html');
  await expect(page).toHaveTitle(/MOZ EQUIPA/i);
  await page.locator('#staffName').fill('Ana');
  await page.locator('#staffRole').fill('Trancista');
  await page.locator('#staffStart').fill('08:00');
  await page.locator('#staffEnd').fill('17:00');
  await page.locator('#staffBreak').fill('60');
  await page.locator('#staffForm button[type="submit"]').click();

  await expect(page.locator('#teamList')).toContainText('Ana');
  await expect(page.locator('#scheduleGrid .day-card').first()).toContainText('Ana');
  await expect(page.locator('#scheduleGrid .day-card').last()).toContainText('Sem turnos registados');

  await page.locator('[data-edit]').click();
  await page.locator('#staffRole').fill('Especialista em tranças');
  await page.locator('[name="workday"][value="6"]').check();
  await page.locator('#staffForm button[type="submit"]').click();
  await expect(page.locator('#teamList')).toContainText('Especialista em tranças');
  await expect(page.locator('#scheduleGrid .day-card').last()).toContainText('Ana');

  await page.reload();
  await expect(page.locator('#teamList')).toContainText('Especialista em tranças');
  await page.evaluate(() => { window.confirm = () => true; });
  await page.locator('[data-delete]').click();
  await expect(page.locator('#teamList')).toContainText('Ainda não adicionaste profissionais');
});

test('MOZ EQUIPA validates shifts and safely renders user-entered names', async ({ page }) => {
  await page.goto('/moz-equipa.html');
  await page.locator('#staffName').fill('<img src=x onerror=alert(1)>');
  await page.locator('#staffRole').fill('Manicure');
  await page.locator('#staffStart').fill('17:00');
  await page.locator('#staffEnd').fill('08:00');
  await page.locator('#staffForm button[type="submit"]').click();
  await expect(page.locator('#formStatus')).toContainText('hora de saída');
  await page.locator('#staffStart').fill('08:00');
  await page.locator('#staffEnd').fill('17:00');
  await page.locator('[name="workday"]').evaluateAll(elements => elements.forEach(element => { element.checked = false; }));
  await page.locator('#staffForm button[type="submit"]').click();
  await expect(page.locator('#formStatus')).toContainText('pelo menos um dia');
  await page.locator('[name="workday"][value="0"]').check();
  await page.locator('#staffForm button[type="submit"]').click();
  await expect(page.locator('#teamList img')).toHaveCount(0);
  await expect(page.locator('#teamList')).toContainText('<img src=x onerror=alert(1)>');
});

test('MOZ EQUIPA exports CSV and remains usable on a narrow mobile screen', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('/moz-equipa.html');
  await page.locator('#staffName').fill('Ana');
  await page.locator('#staffRole').fill('Manicure');
  await page.locator('#staffForm button[type="submit"]').click();
  const downloadPromise = page.waitForEvent('download');
  await page.locator('#exportCsv').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('moz-equipa-escala.csv');
  await expect(page.locator('#exportStatus')).toContainText('CSV preparado');
  const dimensions = await page.evaluate(() => ({scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth}));
  expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.client);
  await expect(page.locator('#printSchedule')).toBeVisible();
});
