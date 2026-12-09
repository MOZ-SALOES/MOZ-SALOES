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

test('public website has restrained entrance motion and reduced-motion fallback', async ({ page }) => {
  await page.goto('/');
  const initial = await page.locator('.hero').evaluate(node => getComputedStyle(node).animationName);
  expect(initial).toContain('mozSiteIntro');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const reduced = await page.locator('.hero').evaluate(node => getComputedStyle(node).animationName);
  expect(reduced).toBe('none');
  await expect(page.locator('#moz-motion-polish')).toBeAttached();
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

 
test('site animation preference is available in site settings and persists independently', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const details = page.locator('#mozSettingsSummary');
  await details.click();
  const toggle = page.locator('#mozSiteAnimationsToggle');
  await expect(toggle).toBeVisible();
  await expect(toggle).toBeChecked();
  await toggle.uncheck();
  await expect(page.locator('body')).toHaveClass(/moz-motion-disabled/);
  await page.reload();
  await page.locator('#mozSettingsSummary').click();
  await expect(page.locator('#mozSiteAnimationsToggle')).not.toBeChecked();
  await expect(page.locator('body')).toHaveClass(/moz-motion-disabled/);
});
