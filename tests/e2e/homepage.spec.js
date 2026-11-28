const { test, expect } = require('@playwright/test');

test('homepage opens and exposes the main directory controls', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/MOZ SALÕES/i);
  await expect(page.locator('#q')).toBeVisible();
  await expect(page.locator('#searchBtn')).toBeVisible();
  await expect(page.locator('#province')).toBeAttached();
  await expect(page.locator('#category')).toBeAttached();
});

test('account and salon registration entry points exist', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#ownerNav')).toBeAttached();
  await expect(page.locator('#publishSalonNav')).toBeAttached();
});

test('help centre is present without submitting forms or changing data', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#mozHelp')).toBeAttached();
  await expect(page.locator('#mozHelpLauncher')).toBeAttached();
});
