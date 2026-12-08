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
  expect(worker).toContain("'./moz-cresce-suite.js'");
  expect(worker).toContain('moz-saloes-shell-v40');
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

test('MOZ CRESCE builds and stores a four-week marketing calendar', async ({ page }) => {
  await page.goto('/moz-cresce.html');
  await page.locator('#calendarStart').fill('2026-12-14');
  await page.locator('#calendarFocus').selectOption('slots');
  await page.locator('#calendarDays').selectOption('3');
  await page.locator('#buildCalendar').click();
  await expect(page.locator('#calendarOutput .suite-row')).toHaveCount(12);
  await page.locator('#saveCalendar').click();
  await expect(page.locator('#calendarStatus')).toContainText('guardado');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('moz-cresce-calendar-v1')));
  expect(saved).toHaveLength(12);
});

test('MOZ CRESCE creates an open-slot announcement and a client reactivation message', async ({ page }) => {
  await page.goto('/moz-cresce.html');
  await page.locator('#slotService').fill('Manicure gel');
  await page.locator('#slotDate').fill('2026-12-19');
  await page.locator('#slotTime').fill('14:30');
  await page.locator('#slotPlace').fill('Matola');
  await page.locator('#makeSlotPost').click();
  await expect(page.locator('#slotText')).toHaveValue(/Manicure gel/);
  await expect(page.locator('#slotText')).toHaveValue(/14:30/);
  await page.locator('#returnService').fill('Tranças');
  await page.locator('#returnSalon').fill('Studio Ana');
  await page.locator('#returnName').fill('Ana');
  await page.locator('#makeReturnMessage').click();
  await expect(page.locator('#returnText')).toHaveValue(/Studio Ana/);
  await expect(page.locator('#returnText')).toHaveValue(/Ana/);
});

test('MOZ CRESCE weekly challenge persists progress and growth diagnosis validates funnel', async ({ page }) => {
  await page.goto('/moz-cresce.html');
  await page.locator('#challengeChecks input[value="profile"]').check();
  await page.reload();
  await expect(page.locator('#challengeChecks input[value="profile"]')).toBeChecked();
  await page.locator('#diagReach').fill('100');
  await page.locator('#diagLeads').fill('20');
  await page.locator('#diagBookings').fill('8');
  await page.locator('#diagVisits').fill('6');
  await page.locator('#runDiagnosis').click();
  await expect(page.locator('#diagnosisResult')).toContainText('funil');
  await page.locator('#diagBookings').fill('25');
  await page.locator('#runDiagnosis').click();
  await expect(page.locator('#diagnosisResult')).toContainText('não parecem coerentes');
});

test('MOZ CRESCE promotes team members only after consent', async ({ page }) => {
  await page.goto('/moz-cresce.html');
  await page.locator('#staffName').fill('Célia');
  await page.locator('#staffSkill').fill('Tranças e penteados');
  await page.locator('#staffSalon').fill('Studio Ana');
  await page.locator('#makeStaffPost').click();
  await expect(page.locator('#staffStatus')).toContainText('autorização');
  await page.locator('#staffConsent').check();
  await page.locator('#makeStaffPost').click();
  await expect(page.locator('#staffText')).toHaveValue(/Célia/);
  await expect(page.locator('#staffText')).toHaveValue(/Tranças e penteados/);
});
