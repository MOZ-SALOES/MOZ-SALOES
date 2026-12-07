const { test, expect } = require('@playwright/test');

test('owner dashboard exposes private stock controls on desktop and mobile', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#ownerInventoryCard')).toBeAttached();
  await expect(page.locator('#ownerInventoryForm')).toBeAttached();
  await expect(page.locator('#ownerInventorySalon')).toBeAttached();
  await expect(page.locator('#ownerInventoryName')).toHaveAttribute('maxlength', '100');
  await expect(page.locator('#ownerInventoryQuantity')).toHaveAttribute('min', '0');
  await expect(page.locator('#ownerInventoryMinimum')).toHaveAttribute('min', '0');
  await expect(page.locator('#ownerInventoryExport')).toHaveText('Exportar stock CSV');
});

test('stock is private to salon owners and uses the existing free Supabase connection', async ({ page }) => {
  const migration = await page.request.get('/supabase/migrations/20261207172000_add_private_salon_inventory.sql');
  const sql = await migration.text();
  expect(sql).toContain('enable row level security');
  expect(sql).toContain('salon_inventory_owner_select');
  expect(sql).toContain('salon_inventory_owner_insert');
  expect(sql).toContain('salon_inventory_owner_update');
  expect(sql).toContain('salon_inventory_owner_delete');
  expect(sql).toContain('s.owner_id=(select auth.uid())');
  expect(sql).toContain('revoke all on table public.salon_inventory_items from anon, public');
  expect(sql).not.toContain('service_role');
  const response = await page.request.get('/app.js');
  const source = await response.text();
  expect(source).toContain("from('salon_inventory_items')");
  expect(source).toContain('function loadOwnerInventory(salonIds)');
  expect(source).toContain('ownerInventorySalonIds.includes(salonId)');
  expect(source).toContain("download='moz-saloes-stock.csv'");
  expect(source).not.toContain('stripe.com');
  expect(source).not.toContain('paypal.com');
});

test('stock alerts use the owner-defined minimum and allow stock to fall below it', async ({ page }) => {
  const response = await page.request.get('/app.js');
  const source = await response.text();
  expect(source).toContain('Number(item.quantity)<=Number(item.minimum_quantity)');
  const migration = await page.request.get('/supabase/migrations/20261207172000_add_private_salon_inventory.sql');
  const sql = await migration.text();
  expect(sql).toContain('check (minimum_quantity >= 0)');
  expect(sql).not.toContain('minimum_quantity <= quantity');
});
