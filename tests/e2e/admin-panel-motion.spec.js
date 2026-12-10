const { test, expect } = require('@playwright/test');

test('administrative panel includes configurable motion and fast notification fallback', async ({ page }) => {
  const response = await page.request.get('/admin.js');
  expect(response.ok()).toBeTruthy();
  const source = await response.text();
  expect(source).toContain('id="adminAnimationsToggle"');
  expect(source).toContain('moz-admin:animations:v1:');
  expect(source).toContain('function animateAdminAttention()');
  expect(source).toContain('.p-attention-banner');
  expect(source).toContain('startAdminNotificationPolling');
  expect(source).toContain('setInterval(()=>refreshAdminNotifications()');
  expect(source).toContain("payload?.table==='admin_notifications'");
  expect(source).toContain('prefers-reduced-motion:reduce');
  expect(source).toContain("state.user.id,String(motionToggle.checked)");
});
