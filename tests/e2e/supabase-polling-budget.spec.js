const { test, expect } = require('@playwright/test');

test('authenticated app keeps a bounded fallback sync interval and prevents overlapping polls', async ({ page }) => {
  const response = await page.request.get('/app-shell.js');
  expect(response.ok()).toBeTruthy();
  const source = await response.text();

  expect(source).toContain('pollBusy:false');
  expect(source).toContain('state.pollBusy)return');
  expect(source).toContain('await Promise.all([loadNotifications(),loadBookings()])');
  expect(source).toContain('}},45000);');
  expect(source).not.toContain('}},12000);');
});
