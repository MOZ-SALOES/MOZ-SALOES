const { test, expect } = require('@playwright/test');

test('MOZ Loja explains free listing and keeps moderation private by default', async ({ page }) => {
  await page.goto('/loja.html');
  await expect(page).toHaveTitle(/MOZ Loja/i);
  await expect(page.locator('#productForm')).toBeVisible();
  await expect(page.locator('#adminModeration')).toBeHidden();
  await expect(page.locator('#catalogStatus')).toContainText(/catálogo|ligação|estrutura/i);
});

test('MOZ Loja schema delegates moderation to trusted admin and resets edited products', async ({ request }) => {
  const response = await request.get('/docs/moz-loja-schema-proposal.sql');
  expect(response.ok()).toBeTruthy();
  const sql = await response.text();
  expect(sql).toContain('private.is_admin()');
  expect(sql).toContain('guard_marketplace_product_fields');
  expect(sql).toContain("new.status := 'pending'");
  expect(sql).toContain('Seller updates own products');
  expect(sql).toContain('Admin manages marketplace products');
  expect(sql).toContain('revoke all on public.marketplace_products');
});
