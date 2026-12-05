const { test, expect } = require('@playwright/test');

test('homepage offers optional nearby salon sorting without requiring location', async ({ page }) => {
  await page.goto('/');
  const nearbyButton = page.getByRole('button', { name: /Perto de mim/ });
  await expect(nearbyButton).toBeVisible();
  await expect(page.locator('#sortPrice option[value="distance"]')).toBeDisabled();
  await expect(page.locator('#nearbyStatus')).toContainText('apenas se quiseres');
});

test('nearby sorting uses device location only after user action', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: -25.9692, longitude: 32.5732 });
  await page.goto('/');
  await page.getByRole('button', { name: /Perto de mim/ }).evaluate(button => button.click());
  await expect(page.locator('#sortPrice')).toHaveValue('distance');
  await expect(page.locator('#sortPrice option[value="distance"]')).toBeEnabled();
  await expect(page.locator('#nearbyStatus')).toContainText('Não guardamos a tua posição');
  await expect(page.getByRole('button', { name: /A ordenar por proximidade/ })).toBeVisible();
});

test('nearby sorting explains when location permission is denied', async ({ page, context }) => {
  await context.grantPermissions([]);
  await page.goto('/');
  await page.getByRole('button', { name: /Perto de mim/ }).evaluate(button => button.click());
  await expect(page.locator('#nearbyStatus')).toContainText(/não foi autorizada|não foi possível obter/i);
});
