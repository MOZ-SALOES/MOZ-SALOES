const { test, expect } = require('@playwright/test');

test('professional card builder is available without account or database', async ({ page }) => {
  await page.goto('/cartao-profissional.html');
  await expect(page).toHaveTitle(/Cartão Profissional MOZ/i);
  await expect(page.locator('#cardForm')).toBeVisible();
  await expect(page.locator('#businessCard')).toBeVisible();
  await expect(page.locator('#printCard')).toBeDisabled();
  await expect(page.locator('script[src="./vendor/qrcodejs/qrcode.min.js"]')).toHaveCount(1);
});

test('professional card generates a local QR code and print action', async ({ page }) => {
  await page.goto('/cartao-profissional.html');
  await page.locator('#businessName').fill('Salão Teste');
  await page.locator('#services').fill('Tranças e manicure');
  await page.locator('#profileUrl').fill('https://example.com/perfil');
  await page.getByRole('button', { name: 'Criar cartão e QR' }).click();
  await expect(page.locator('#outBusiness')).toHaveText('Salão Teste');
  await expect(page.locator('#outServices')).toHaveText('Tranças e manicure');
  await expect(page.locator('#qrCode img')).toBeVisible();
  await expect(page.locator('#qrCode img')).toHaveAttribute('src', /^data:image\/png;base64,/);
  await expect(page.locator('#printCard')).toBeEnabled();
});

test('professional card rejects non-http URLs and does not persist form data', async ({ page }) => {
  await page.goto('/cartao-profissional.html');
  await page.locator('#businessName').fill('Salão Teste');
  await page.locator('#profileUrl').fill('javascript:alert(1)');
  await page.getByRole('button', { name: 'Criar cartão e QR' }).click();
  await expect(page.locator('#formError')).toContainText('endereço público válido');
  const storage = await page.evaluate(() => ({ local: Object.keys(localStorage), session: Object.keys(sessionStorage) }));
  expect(storage.local).toEqual([]);
  expect(storage.session).toEqual([]);
});
