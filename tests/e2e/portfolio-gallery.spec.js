const { test, expect } = require('@playwright/test');

test('owner portfolio accepts multiple images and previews selected work', async ({ page }) => {
  await page.goto('/');
  const upload = page.locator('#ownerPortfolioFile');
  await expect(upload).toHaveAttribute('multiple', '');
  await expect(upload).toHaveAttribute('accept', 'image/jpeg,image/png,image/webp');
  await expect(page.locator('#ownerPortfolioPreview')).toBeAttached();
  await expect(page.locator('#ownerPortfolioStatus')).toBeAttached();
  await expect(page.locator('#ownerPortfolioForm')).toContainText('até 8 fotografias de cada vez');
  await expect(page.locator('#ownerPortfolioForm')).toContainText('optimizadas antes do envio');
});

test('owner portfolio provides a cover-photo management area', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#ownerSettingsPhotoList')).toBeAttached();
  await expect(page.locator('#ownerPortfolioForm')).toContainText('Legenda para este conjunto');
});
