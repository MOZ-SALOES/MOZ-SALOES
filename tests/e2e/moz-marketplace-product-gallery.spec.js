const { test, expect } = require('@playwright/test');
const vm = require('node:vm');

test.describe('MOZ MERCADO — galerias de produtos e montra do vendedor', () => {
  test('página, galerias e montra existem e adaptam-se ao telemóvel', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/moz-mercado.html');
    await expect(page).toHaveTitle(/MOZ MERCADO/i);
    await expect(page.locator('#productImage')).toHaveAttribute('multiple', '');
    await expect(page.locator('#productImage')).toHaveAttribute('accept', 'image/jpeg,image/png,image/webp');
    await expect(page.locator('#sellerStoreViewer')).toBeAttached();
    await expect(page.locator('#sellerStoreViewer')).toBeHidden();
    await expect(page.locator('#productPhotoViewer')).toBeAttached();
    await expect(page.locator('#productPhotoViewer')).toBeHidden();
    const dimensions = await page.evaluate(() => ({
      width: document.documentElement.clientWidth,
      scroll: document.documentElement.scrollWidth
    }));
    expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.width + 1);
  });

  test('limita anúncios a oito fotografias e guarda a capa separada das adicionais', async ({ page }) => {
    const response = await page.request.get('/moz-mercado.html');
    expect(response.ok()).toBeTruthy();
    const html = await response.text();
    expect(html).toContain('files.length>8');
    expect(html).toContain('image_path:paths[0]');
    expect(html).toContain('image_paths:paths.slice(1)');
    expect(html).toContain('row.photoPaths=[row.image_path');
    expect(html).toContain('row.photoUrls=row.photoUrls.filter(Boolean)');
    expect(html).toContain('openProductGallery');
    expect(html).toContain('data-product-photo');
    expect(html).toContain('data-store-photo');
  });

  test('a loja reúne produtos do mesmo vendedor e cada produto abre a sua galeria', async ({ page }) => {
    const response = await page.request.get('/moz-mercado.html');
    const html = await response.text();
    expect(html).toContain('function openSellerStore');
    expect(html).toContain('listings.filter(row=>row.salon_id===salonId)');
    expect(html).toContain('sellerStoreGrid');
    expect(html).toContain('function openProductGallery');
    expect(html).toContain('photoViewerPrev');
    expect(html).toContain('photoViewerNext');
    expect(html).toContain('touchstart');
    expect(html).toContain('touchend');
  });

  test('migração protege fotografias adicionais e mantém a capa compatível', async ({ page }) => {
    const response = await page.request.get('/supabase/migrations/20261211230000_marketplace_multiple_product_photos.sql');
    expect(response.ok()).toBeTruthy();
    const sql = await response.text();
    expect(sql).toContain("add column if not exists image_paths text[] not null default '{}'");
    expect(sql).toContain('cardinality(image_paths)<=7');
    expect(sql).toContain('image_path=any(image_paths)');
    expect(sql).toContain('auth.uid()');
    expect(sql).toContain('beauty-marketplace-images');
  });

  test('JavaScript inline do mercado compila sem erros de sintaxe', async ({ page }) => {
    const response = await page.request.get('/moz-mercado.html');
    const html = await response.text();
    const scripts = await page.evaluate(source => {
      const parsed = new DOMParser().parseFromString(source, 'text/html');
      return [...parsed.querySelectorAll('script')]
        .filter(node => !node.hasAttribute('src'))
        .map(node => node.textContent || '')
        .filter(code => code.trim());
    }, html);
    expect(scripts.length).toBeGreaterThan(0);
    for (const code of scripts) expect(() => new vm.Script(code)).not.toThrow();
  });
});
