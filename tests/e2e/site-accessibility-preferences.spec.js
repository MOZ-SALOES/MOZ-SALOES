const { test, expect } = require('@playwright/test');

test('site appearance preferences are available, applied and persisted', async ({ page }) => {
  await page.goto('/');
  await page.locator('#enterMozSite').click();
  await expect(page.locator('#mozIntro')).toBeHidden();
  await page.locator('#mozSettingsSummary').click();
  await expect(page.locator('#mozThemeSelect')).toBeVisible();
  await expect(page.locator('#mozTextSizeSelect')).toBeAttached();
  await expect(page.locator('#mozMotionToggle')).toBeAttached();

  await page.locator('#mozThemeSelect').selectOption('dark');
  await page.locator('#mozTextSizeSelect').selectOption('large');
  await page.locator('#mozContrastSelect').selectOption('high');
  await page.locator('#mozMotionToggle').uncheck();

  await expect(page.locator('html')).toHaveAttribute('data-moz-theme', 'dark');
  await expect(page.locator('html')).toHaveAttribute('data-moz-text-size', 'large');
  await expect(page.locator('html')).toHaveAttribute('data-moz-contrast', 'high');
  await expect(page.locator('html')).toHaveAttribute('data-moz-motion', 'off');

  await page.reload();
  await expect(page.locator('#mozThemeSelect')).toHaveValue('dark');
  await expect(page.locator('#mozTextSizeSelect')).toHaveValue('large');
  await expect(page.locator('#mozContrastSelect')).toHaveValue('high');
  await expect(page.locator('#mozMotionToggle')).not.toBeChecked();
  await expect(page.locator('html')).toHaveAttribute('data-moz-theme', 'dark');
  await expect(page.locator('html')).toHaveAttribute('data-moz-text-size', 'large');
  await expect(page.locator('html')).toHaveAttribute('data-moz-motion', 'off');
});

test('site automatic theme follows the device preference', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await expect(page.locator('#mozThemeSelect')).toHaveValue('system');
  await expect(page.locator('html')).toHaveAttribute('data-moz-theme', 'dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('html')).toHaveAttribute('data-moz-theme', 'light');
});

test('site preference controls remain usable on narrow mobile screens', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/');
  await page.locator('#enterMozSite').click();
  await expect(page.locator('#mozIntro')).toBeHidden();
  await page.locator('#mozSettingsSummary').click();
  await expect(page.locator('#mozThemeSelect')).toBeVisible();
  await expect(page.locator('#mozTextSizeSelect')).toBeVisible();
  await expect(page.locator('#mozContrastSelect')).toBeVisible();
  await expect(page.locator('#mozMotionToggle')).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth
  }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport);
});
