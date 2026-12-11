const { test, expect } = require('@playwright/test');

test('settings are directly accessible from the app header without requiring sign-in', async ({ page }) => {
  await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
  await page.route('https://unpkg.com/**', route => route.abort());
  await page.goto('/app.html');

  const shortcut = page.getByRole('button', { name: 'Abrir definições' });
  await expect(shortcut).toBeVisible();
  await shortcut.click();

  await expect(page.locator('#screen-account')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Conta e preferências.' })).toBeVisible();
  await expect(page.locator('#appThemeSelect')).toBeVisible();
  await expect(page.locator('#appTextSize')).toBeVisible();
  await expect(page.locator('#appContrastSelect')).toBeVisible();
  await expect(page.locator('#appAnimationsToggle')).toBeVisible();
  await expect(page.locator('#appHapticsToggle')).toBeVisible();
});

test('app settings are functional and persist for a guest device', async ({ page }) => {
  await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
  await page.route('https://unpkg.com/**', route => route.abort());
  await page.goto('/app.html');
  await page.getByRole('button', { name: 'Abrir definições' }).click();

  await page.locator('#appThemeSelect').selectOption('dark');
  await expect(page.locator('body')).toHaveAttribute('data-theme', 'dark');
  await page.locator('#appTextSize').selectOption('large');
  await expect(page.locator('body')).toHaveClass(/text-large/);
  await page.locator('#appContrastSelect').selectOption('high');
  await expect(page.locator('body')).toHaveAttribute('data-contrast', 'high');
  await page.locator('#appAnimationsToggle').uncheck();
  await expect(page.locator('body')).toHaveClass(/motion-disabled/);

  await page.reload();
  await page.getByRole('button', { name: 'Abrir definições' }).click();
  await expect(page.locator('#appThemeSelect')).toHaveValue('dark');
  await expect(page.locator('#appTextSize')).toHaveValue('large');
  await expect(page.locator('#appContrastSelect')).toHaveValue('high');
  await expect(page.locator('#appAnimationsToggle')).not.toBeChecked();
});

test('settings shortcut fits small mobile screens and remains keyboard accessible', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
  await page.route('https://unpkg.com/**', route => route.abort());
  await page.goto('/app.html');

  const shortcut = page.getByRole('button', { name: 'Abrir definições' });
  await expect(shortcut).toBeVisible();
  await shortcut.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#screen-account')).toBeVisible();

  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth
  }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport);
});
