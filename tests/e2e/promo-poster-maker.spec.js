const { test, expect } = require('@playwright/test');

test('o endereço legado do criador de cartazes encaminha para o estúdio único MOZ DIVULGA', async ({ page }) => {
  await page.goto('/criador-cartazes.html');
  await expect(page).toHaveURL(/moz-divulga\.html$/);
  await expect(page).toHaveTitle(/MOZ DIVULGA/i);
  await expect(page.locator('#poster')).toHaveAttribute('width', '2160');
  await expect(page.locator('#poster')).toHaveAttribute('height', '2700');
});
