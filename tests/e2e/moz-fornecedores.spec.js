const { test, expect } = require('@playwright/test');

test('MOZ Fornecedores is linked and included in the PWA shell', async ({ page }) => {
  await page.goto('/');
  await page.locator('#enterMozSite').click();
  await expect(page.locator('#mozIntro')).toBeHidden();
  await page.locator('#mozToolsMenu > summary').click();
  await expect(page.locator('#mozToolsMenu a[href="./moz-fornecedores.html"]')).toBeVisible();
  const sw = await page.request.get('/sw.js');
  expect(await sw.text()).toContain("'./moz-fornecedores.html'");
});

test('MOZ Fornecedores stores private contacts, filters and prepares WhatsApp', async ({ page }) => {
  await page.goto('/moz-fornecedores.html');
  await expect(page).toHaveTitle(/MOZ FORNECEDORES/i);
  await expect(page.locator('body')).toContainText('não são enviados ao MOZ SALÕES');
  await expect(page.locator('#list .empty')).toBeVisible();

  await page.locator('#name').fill('Distribuidora de Teste');
  await page.locator('#categories').selectOption('Tranças e extensões');
  await page.locator('#province').selectOption('Maputo Província');
  await page.locator('#district').fill('Matola');
  await page.locator('#phone').fill('258841234567');
  await page.locator('#products').fill('Tranças e extensões sintéticas');
  await page.locator('#saveBtn').click();

  await expect(page.locator('#total')).toHaveText('1');
  await expect(page.locator('#list')).toContainText('Distribuidora de Teste');
  await expect(page.locator('#list a[href^="https://wa.me/258841234567"]')).toBeVisible();

  await page.reload();
  await expect(page.locator('#total')).toHaveText('1');
  await page.locator('#provinceFilter').selectOption('Maputo Província');
  await expect(page.locator('#list')).toContainText('Matola');
  await page.locator('#search').fill('não existe');
  await expect(page.locator('#list .empty')).toBeVisible();
});

test('MOZ Fornecedores edits, deletes and exports contacts', async ({ page }) => {
  await page.goto('/moz-fornecedores.html');
  await page.locator('#name').fill('Loja para editar');
  await page.locator('#categories').selectOption('Unhas e manicure');
  await page.locator('#province').selectOption('Sofala');
  await page.locator('#saveBtn').click();

  await page.locator('[data-edit]').click();
  await page.locator('#name').fill('Loja actualizada');
  await page.locator('#saveBtn').click();
  await expect(page.locator('#list')).toContainText('Loja actualizada');

  const downloadPromise = page.waitForEvent('download');
  await page.locator('#exportBtn').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('moz-fornecedores-agenda.csv');

  page.on('dialog', dialog => dialog.accept());
  await page.locator('[data-delete]').click();
  await expect(page.locator('#total')).toHaveText('0');
});
