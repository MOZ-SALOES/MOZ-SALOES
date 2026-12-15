const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

test('service procedure details are captured and shown to customers', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.owner-service-duration').first()).toHaveAttribute('min', '5');
  await expect(page.locator('.owner-service-duration').first()).toHaveAttribute('max', '1440');
  await expect(page.locator('.owner-service-price-type').first()).toBeVisible();
  await expect(page.locator('.owner-service-details').first()).toBeVisible();

  const response = await page.request.get('/app.js');
  expect(response.ok()).toBeTruthy();
  const source = await response.text();
  expect(source).toContain('duration_minutes:x.duration');
  expect(source).toContain('procedure_details:x.details');
  expect(source).toContain('service?.duration_minutes');
  expect(source).toContain('service?.procedure_details?.description');
  expect(source).toContain('x.procedure_details?.description');
  expect(source).toContain("x.price_type==='from'");

  const migration = fs.readFileSync(path.join(__dirname, '../../supabase/migrations/20261215130000_add_service_procedure_details.sql'), 'utf8');
  expect(migration).toContain('procedure_details jsonb');
  expect(migration).toContain('duration_minutes between 5 and 1440');
  expect(migration).toContain("price_type in ('fixed','variable','from')");
});

test('service procedure form remains usable on narrow mobile viewports', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  await expect(page.locator('.owner-service-duration').first()).toBeVisible();
  await expect(page.locator('.owner-service-price-type').first()).toBeVisible();
  await expect(page.locator('.owner-service-details').first()).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth
  }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport + 1);
});
