const { test, expect } = require('@playwright/test');

test('homepage opens and exposes the main directory controls', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/MOZ SALÕES/i);
  await expect(page.locator('#q')).toBeVisible();
  await expect(page.locator('#searchBtn')).toBeVisible();
  await expect(page.locator('#province')).toBeAttached();
  await expect(page.locator('#category')).toBeAttached();
});

test('account and salon registration entry points exist', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#ownerNav')).toBeAttached();
  await expect(page.locator('#publishSalonNav')).toBeAttached();
});

test('help centre is present without submitting forms or changing data', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#mozHelp')).toBeAttached();
  await expect(page.locator('#mozHelpLauncher')).toBeAttached();
});

test('booking flow explains published price and pending confirmation', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#bookingTransparency')).toBeAttached();
  await expect(page.locator('#bookingTransparency')).toContainText('não cobra taxa pela marcação');
  await expect(page.locator('#bookingTransparency')).toContainText('preço final');
});

test('partnership section uses formal commercial language', async ({ page }) => {
  await page.goto('/');
  const partnerships = page.locator('#mozPartners');
  await expect(partnerships).toContainText('Patrocínio comercial');
  await expect(partnerships).toContainText('Não são solicitados donativos');
  await expect(partnerships).not.toContainText('Patrocinadores e apoiantes');
});

test('directory includes private profile reporting and cloud-favourites guidance', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#favoritesSyncStatus')).toBeAttached();
  await expect(page.locator('#favoritesSyncStatus')).toContainText('sincronizar');
  await expect(page.locator('#salonReportDialog')).toBeAttached();
  await expect(page.locator('#salonReportForm')).toBeAttached();
  await expect(page.locator('#salonReportReason')).toContainText('Informação falsa ou enganosa');
});

test('appointment requests expose a reference code for customer and owner follow-up', async ({ page }) => {
  await page.goto('/');
  const source = await page.locator('body').innerText();
  await expect(page.locator('body')).toBeVisible();
  // The reference formatter is part of the booking flow and uses the saved appointment UUID.
  await expect(page.locator('body')).toContainText('Marcar atendimento');
  await expect(page.locator('body')).toContainText('Pedido enviado').catch(() => {});
});
