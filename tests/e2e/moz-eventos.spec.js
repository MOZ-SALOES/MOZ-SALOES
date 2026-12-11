const { test, expect } = require('@playwright/test');

test('MOZ EVENTOS is linked from professional navigation and cached offline', async ({ page }) => {
  await page.goto('/');
  await page.locator('#enterMozSite').click();
  await expect(page.locator('#mozIntro')).toBeHidden();
  await page.locator('#mozToolsMenu > summary').click();
  await expect(page.locator('#mozToolsMenu a[href="./moz-eventos.html"]')).toBeVisible();

  await page.goto('/ferramentas-profissionais.html');
  await expect(page.locator('a[href="./moz-eventos.html"]')).toContainText('MOZ EVENTOS');
  const sw = await page.request.get('/sw.js');
  const worker = await sw.text();
  expect(worker).toContain('moz-saloes-shell-v42');
  expect(worker).toContain("'./moz-eventos.html'");
  const sitemap = await page.request.get('/sitemap.xml');
  expect(await sitemap.text()).toContain('/moz-eventos.html');
});

test('MOZ EVENTOS calculates a group proposal and cost per participant', async ({ page }) => {
  await page.goto('/moz-eventos.html');
  await expect(page).toHaveTitle(/MOZ EVENTOS/i);
  await page.locator('#salon').fill('Salão Teste Matola');
  await page.locator('#eventType').selectOption('Casamento');
  await page.locator('#participants').fill('3');
  await page.locator('#eventDate').fill('2026-12-20');
  await page.locator('#location').fill('Matola, Maputo');
  await page.locator('.item-name').first().fill('Penteado');
  await page.locator('.item-qty').first().fill('2');
  await page.locator('.item-price').first().fill('500');
  await page.locator('#addItem').click();
  const second = page.locator('.item').nth(1);
  await second.locator('.item-name').fill('Maquilhagem');
  await second.locator('.item-qty').fill('3');
  await second.locator('.item-price').fill('400');
  await page.locator('#transport').fill('300');
  await page.locator('#other').fill('100');
  await page.locator('#discount').fill('10');
  await page.locator('#calculate').click();

  await expect(page.locator('#total')).toHaveText(/2\s?340,00 MT/);
  await expect(page.locator('#perPerson')).toContainText('780');
  await expect(page.locator('#serviceCount')).toHaveText('2');
  await expect(page.locator('#breakdown')).toContainText('Penteado');
  await expect(page.locator('#breakdown')).toContainText('Maquilhagem');
});

test('MOZ EVENTOS validates salon, services, participants and discount', async ({ page }) => {
  await page.goto('/moz-eventos.html');
  await page.locator('#calculate').click();
  await expect(page.locator('#status')).toContainText('nome do salão');
  await page.locator('#salon').fill('Salão de Teste');
  await page.locator('#calculate').click();
  await expect(page.locator('#status')).toContainText('pelo menos um serviço');
  await page.locator('.item-name').first().fill('Tranças');
  await page.locator('#participants').fill('0');
  await page.locator('#calculate').click();
  await expect(page.locator('#status')).toContainText('participantes');
  await page.locator('#participants').fill('2');
  await page.locator('#discount').fill('101');
  await page.locator('#calculate').click();
  await expect(page.locator('#status')).toContainText('valores');
});

test('MOZ EVENTOS saves private drafts without saving the customer phone', async ({ page }) => {
  await page.goto('/moz-eventos.html');
  await page.locator('#salon').fill('Salão Privado');
  await page.locator('.item-name').first().fill('Manicure');
  await page.locator('.item-price').first().fill('350');
  await page.locator('#phone').fill('841234567');
  await page.locator('#save').click();
  await expect(page.locator('#saved')).toContainText('Salão Privado');
  await expect(page.locator('#status')).toContainText('WhatsApp não é guardado');
  const storage = await page.evaluate(() => Object.entries(localStorage).filter(([key]) => key.startsWith('moz-eventos-proposals-v1:')).map(([, value]) => value).join(' '));
  expect(storage).toContain('Salão Privado');
  expect(storage).not.toContain('841234567');
  await page.reload();
  await expect(page.locator('#saved')).toContainText('Salão Privado');
  await page.locator('[data-load]').click();
  await expect(page.locator('#salon')).toHaveValue('Salão Privado');
});

test('MOZ EVENTOS prepares WhatsApp proposal and supports narrow mobile layout', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('/moz-eventos.html');
  await expect(page.locator('#calculate')).toBeVisible();
  await expect(page.locator('body')).toContainText('não recebe pagamentos');
  await page.locator('#salon').fill('Salão Mobile');
  await page.locator('.item-name').first().fill('Penteado');
  await page.locator('.item-price').first().fill('800');
  await page.locator('#phone').fill('841234567');
  await page.evaluate(() => { window.__openedMozUrl = ''; window.open = url => { window.__openedMozUrl = String(url); }; });
  await page.locator('#whatsapp').click();
  await expect.poll(() => page.evaluate(() => window.__openedMozUrl)).toBeTruthy();
  const openedUrl = await page.evaluate(() => window.__openedMozUrl);
  expect(openedUrl).toContain('https://wa.me/258841234567?text=');
  await expect(page.locator('#shareStatus')).toContainText('preparada');
  await expect(page.locator('#print')).toBeVisible();
});
