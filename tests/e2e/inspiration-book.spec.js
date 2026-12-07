const { test, expect } = require('@playwright/test');

test('inspiration book opens with a private local gallery', async ({ page }) => {
  await page.goto('/caderno-inspiracoes.html');
  await expect(page).toHaveTitle(/Caderno de Inspirações/i);
  await expect(page.locator('#photo')).toBeVisible();
  await expect(page.locator('#gallery .empty')).toContainText('caderno está vazio');
  await expect(page.locator('body')).toContainText('Não são enviadas para a Internet');
});

test('inspiration book validates file selection and saves compressed references locally', async ({ page }) => {
  await page.goto('/caderno-inspiracoes.html');
  await page.locator('#title').fill('Tranças médias');
  await page.locator('#notes').fill('Comprimento até aos ombros');
  await page.locator('#photo').setInputFiles({
    name: 'reference.png',
    mimeType: 'image/png',
    buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jXioAAAAASUVORK5CYII=', 'base64'),
  });
  await page.getByRole('button', { name: /Guardar inspiração/ }).click();
  await expect(page.locator('#gallery .card')).toHaveCount(1);
  await expect(page.locator('#gallery .card h3')).toHaveText('Tranças médias');
  await expect(page.locator('#gallery .card p')).toContainText('Comprimento até aos ombros');
  await page.reload();
  await expect(page.locator('#gallery .card')).toHaveCount(1);
  await expect(page.locator('#gallery .card h3')).toHaveText('Tranças médias');
});

test('inspiration book filters and deletes a local reference', async ({ page }) => {
  await page.goto('/caderno-inspiracoes.html');
  await page.locator('#title').fill('Unhas francesas');
  await page.locator('#category').selectOption('Unhas');
  await page.locator('#photo').setInputFiles({
    name: 'nails.png',
    mimeType: 'image/png',
    buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jXioAAAAASUVORK5CYII=', 'base64'),
  });
  await page.getByRole('button', { name: /Guardar inspiração/ }).click();
  await page.locator('#filter').selectOption('Unhas');
  await expect(page.locator('#gallery .card')).toHaveCount(1);
  page.on('dialog', dialog => dialog.accept());
  await page.locator('#gallery .card button').click();
  await expect(page.locator('#gallery .empty')).toBeVisible();
});

test('inspiration book is linked and pre-cached for offline use', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('a[href="./caderno-inspiracoes.html"]')).toBeAttached();
  const response = await page.request.get('/sw.js');
  const worker = await response.text();
  expect(worker).toContain('moz-saloes-shell-v30');
  expect(worker).toContain('./caderno-inspiracoes.html');
  const sitemap = await page.request.get('/sitemap.xml');
  expect(await sitemap.text()).toContain('/caderno-inspiracoes.html');
});
