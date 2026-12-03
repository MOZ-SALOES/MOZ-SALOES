const { test, expect } = require('@playwright/test');

test('poster maker renders an editable vertical design without account', async ({ page }) => {
  await page.goto('/criador-cartazes.html');
  await expect(page).toHaveTitle(/Criador de Cartazes MOZ/i);
  await expect(page.locator('#poster')).toHaveAttribute('width', '1080');
  await expect(page.locator('#poster')).toHaveAttribute('height', '1350');
  await expect(page.locator('#download')).toBeVisible();
  await expect(page.locator('#share')).toBeVisible();
});

test('poster maker updates content and exports PNG locally', async ({ page }) => {
  await page.goto('/criador-cartazes.html');
  await page.locator('#brand').fill('BB Fashion');
  await page.locator('#headline').fill('Tranças com estilo');
  await page.locator('#offer').fill('Tranças e picotagem');
  await expect(page.locator('#status')).toContainText('Pré-visualização actualizada');
  const downloadPromise = page.waitForEvent('download');
  await page.locator('#download').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('cartaz-moz-saloes.png');
});

test('poster maker accepts local image files without uploading them', async ({ page }) => {
  await page.goto('/criador-cartazes.html');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/pXcAAAAASUVORK5CYII=', 'base64');
  await page.locator('#photo').setInputFiles({name:'sample.png',mimeType:'image/png',buffer:png});
  await expect(page.locator('#status')).toContainText('Pré-visualização actualizada');
  const storage = await page.evaluate(() => ({local:Object.keys(localStorage),session:Object.keys(sessionStorage)}));
  expect(storage.local).toEqual([]);
  expect(storage.session).toEqual([]);
});
