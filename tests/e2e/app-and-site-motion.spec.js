const { test, expect } = require('@playwright/test');

test('app panels animate smoothly and disable motion when requested', async ({ page }) => {
  await page.addInitScript(() => {
    const user = { id: 'motion-owner', email: 'owner@example.com', user_metadata: { full_name: 'Dona do Salão' } };
    localStorage.setItem('sb-wxwbxvvjsgmsrukdfmzq-auth-token', JSON.stringify({ user }));
    localStorage.setItem('moz-app:profile:v1:motion-owner', JSON.stringify({ id: user.id, full_name: 'Dona do Salão', email: user.email, role: 'owner' }));
    localStorage.setItem('moz-app:owner-salons:v1:motion-owner', JSON.stringify([{ id: 'salon-motion', name: 'Salão Movimento', status: 'active' }]));
    localStorage.setItem('moz-app:bookings:v1:motion-owner', '[]');
    localStorage.setItem('moz-app:notifications:v1:motion-owner', '[]');
  });
  await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
  await page.route('https://unpkg.com/**', route => route.abort());
  await page.goto('/app.html');
  await expect(page.locator('#screen-home')).toBeVisible();
  const animation = await page.locator('#screen-home').evaluate(node => getComputedStyle(node).animationName);
  expect(animation).toContain('mozAppScreenEnter');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const reduced = await page.locator('#screen-home').evaluate(node => getComputedStyle(node).animationName);
  expect(reduced).toBe('none');
});

test('users can turn app animations off and new notices animate notification and booking controls', async ({ page }) => {
  await page.addInitScript(() => {
    const user = { id: 'motion-toggle-owner', email: 'owner@example.com', user_metadata: { full_name: 'Dona do Salão' } };
    localStorage.setItem('sb-wxwbxvvjsgmsrukdfmzq-auth-token', JSON.stringify({ user }));
    localStorage.setItem('moz-app:profile:v1:motion-toggle-owner', JSON.stringify({ id: user.id, full_name: 'Dona do Salão', email: user.email, role: 'owner' }));
    localStorage.setItem('moz-app:owner-salons:v1:motion-toggle-owner', JSON.stringify([{ id: 'salon-motion', name: 'Salão Movimento', status: 'active' }]));
    localStorage.setItem('moz-app:bookings:v1:motion-toggle-owner', '[]');
    localStorage.setItem('moz-app:notifications:v1:motion-toggle-owner', '[]');
  });
  await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
  await page.route('https://unpkg.com/**', route => route.abort());
  await page.goto('/app.html');
  await expect(page.locator('#screen-home')).toBeVisible();
  await page.locator('[data-tab="account"]').click();
  const toggle = page.locator('#appAnimationsToggle');
  await expect(toggle).toBeChecked();
  await toggle.uncheck();
  await expect(page.locator('body')).toHaveClass(/motion-disabled/);
  await page.reload();
  await page.locator('[data-tab="account"]').click();
  await expect(page.locator('#appAnimationsToggle')).not.toBeChecked();
  await page.locator('#appAnimationsToggle').check();
  const notificationTab = page.locator('[data-tab="notifications"]');
  await notificationTab.evaluate(node => node.classList.add('notification-arrival'));
  await expect.poll(() => notificationTab.evaluate(node => getComputedStyle(node).animationName)).toBe('mozNotificationArrival');
  const bookingTab = page.locator('[data-tab="bookings"]');
  await bookingTab.evaluate(node => node.classList.add('notification-arrival'));
  await expect.poll(() => bookingTab.evaluate(node => getComputedStyle(node).animationName)).toBe('mozNotificationArrival');
});

test('salon search is accent-insensitive, responsive and combines service and price filters', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('moz-app:directory:v1', JSON.stringify([
      { id: 'salon-eclat', name: 'Éclat Beleza', province: 'Maputo', district: 'KaMpfumo', neighborhood: 'Polana', description: 'Espaço de beleza e cuidados pessoais', provider_type: 'salon' },
      { id: 'salon-brilho', name: 'Brilho Studio', province: 'Gaza', district: 'Xai-Xai', neighborhood: 'Centro', description: 'Serviços profissionais de beleza', provider_type: 'salon' }
    ]));
    localStorage.setItem('moz-app:services:v1', JSON.stringify([
      { id: 'service-eclat', salon_id: 'salon-eclat', name: 'Manicure', price: 500, active: true },
      { id: 'service-brilho', salon_id: 'salon-brilho', name: 'Manicure', price: 900, active: true }
    ]));
  });
  await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
  await page.route('https://unpkg.com/**', route => route.abort());
  await page.goto('/app.html');
  await page.locator('[data-tab="explore"]').click();

  await page.locator('#salonSearch').fill('eclat');
  await expect(page.locator('#salonResults .salon-card')).toHaveCount(1);
  await expect(page.locator('#salonResults h3')).toHaveText('Éclat Beleza');

  await page.locator('#clearSearch').click();
  await page.locator('#salonServiceFilter').selectOption({ label: 'Manicure' });
  await page.locator('#salonMaxPriceFilter').fill('600');
  await expect(page.locator('#salonResults .salon-card')).toHaveCount(1);
  await expect(page.locator('#salonResults h3')).toHaveText('Éclat Beleza');
  await expect(page.locator('#salonFilterSummary')).toHaveText('1 de 2 perfis encontrados');
});

test('general preferences change theme, text size and haptics default on, preview and persist', async ({ page }) => {
  await page.addInitScript(() => {
    window.__vibrationCalls = [];
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: pattern => { window.__vibrationCalls.push(pattern); return true; } });
    const user = { id: 'preferences-owner', email: 'owner@example.com', user_metadata: { full_name: 'Dona do Salão' } };
    localStorage.setItem('sb-wxwbxvvjsgmsrukdfmzq-auth-token', JSON.stringify({ user }));
    localStorage.setItem('moz-app:profile:v1:preferences-owner', JSON.stringify({ id: user.id, full_name: 'Dona do Salão', email: user.email, role: 'owner' }));
    localStorage.setItem('moz-app:owner-salons:v1:preferences-owner', JSON.stringify([{ id: 'salon-preferences', name: 'Salão Preferências', status: 'active' }]));
    localStorage.setItem('moz-app:bookings:v1:preferences-owner', '[]');
    localStorage.setItem('moz-app:notifications:v1:preferences-owner', '[]');
  });
  await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
  await page.route('https://unpkg.com/**', route => route.abort());
  await page.goto('/app.html');
  await page.locator('[data-tab="account"]').click();
  await page.locator('#appThemeSelect').selectOption('dark');
  await expect(page.locator('body')).toHaveAttribute('data-theme', 'dark');
  await page.locator('#appTextSize').selectOption('large');
  await expect(page.locator('body')).toHaveClass(/text-large/);
  await page.locator('#appContrastSelect').selectOption('high');
  await expect(page.locator('body')).toHaveAttribute('data-contrast', 'high');
  await expect(page.locator('#appHapticsToggle')).toBeChecked();
  await page.locator('#appHapticsToggle').uncheck();
  await page.locator('#appHapticsToggle').check();
  await expect.poll(() => page.evaluate(() => window.__vibrationCalls.length)).toBeGreaterThan(0);
  await page.reload();
  await page.locator('[data-tab="account"]').click();
  await expect(page.locator('#appThemeSelect')).toHaveValue('dark');
  await expect(page.locator('#appTextSize')).toHaveValue('large');
  await expect(page.locator('#appContrastSelect')).toHaveValue('high');
  await expect(page.locator('body')).toHaveAttribute('data-contrast', 'high');
  await expect(page.locator('#appHapticsToggle')).toBeChecked();
});
