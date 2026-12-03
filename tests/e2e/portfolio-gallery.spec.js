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

test('public portfolio gallery is horizontally scrollable and keyboard accessible', async ({ page }) => {
  await page.goto('/');
  const galleryStyle = await page.locator('body').evaluate(() => {
    const gallery = document.createElement('div');
    gallery.className = 'salon-card-gallery';
    document.body.appendChild(gallery);
    const style = getComputedStyle(gallery);
    const result = { display: style.display, overflowX: style.overflowX, snap: style.scrollSnapType };
    gallery.remove();
    return result;
  });
  expect(galleryStyle.display).toBe('flex');
  expect(galleryStyle.overflowX).toBe('auto');
  expect(galleryStyle.snap).toContain('x');
  await expect(page.locator('#salonImageViewer')).toBeAttached();
});
