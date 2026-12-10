const { test, expect } = require('@playwright/test');

async function openOwnerApp(page, bookings) {
  await page.addInitScript((items) => {
    const user = { id: 'agenda-owner', email: 'owner@example.com', user_metadata: { full_name: 'Proprietária' } };
    localStorage.setItem('sb-wxwbxvvjsgmsrukdfmzq-auth-token', JSON.stringify({ user }));
    localStorage.setItem('moz-app:profile:v1:agenda-owner', JSON.stringify({ id: user.id, full_name: 'Proprietária', email: user.email, role: 'owner' }));
    localStorage.setItem('moz-app:owner-salons:v1:agenda-owner', JSON.stringify([{ id: 'salon-agenda', name: 'Salão Agenda', status: 'active' }]));
    localStorage.setItem('moz-app:bookings:v1:agenda-owner', JSON.stringify(items));
    localStorage.setItem('moz-app:notifications:v1:agenda-owner', '[]');
  }, bookings);
  await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
  await page.route('https://unpkg.com/**', route => route.abort());
  await page.goto('/app.html');
}

test('owner sees privacy-safe booking indicators calculated from cached appointments', async ({ page }) => {
  await openOwnerApp(page, [
    { id: 'a1', _side: 'owner', customer_id: 'client-1', salon_id: 'salon-agenda', appointment_date: '2026-12-10', appointment_time: '09:00', status: 'accepted', _salonName: 'Salão Agenda', _serviceName: 'Tranças' },
    { id: 'a2', _side: 'owner', customer_id: 'client-1', salon_id: 'salon-agenda', appointment_date: '2026-12-11', appointment_time: '10:00', status: 'pending', _salonName: 'Salão Agenda', _serviceName: 'Tranças' },
    { id: 'a3', _side: 'owner', customer_id: 'client-2', salon_id: 'salon-agenda', appointment_date: '2026-12-11', appointment_time: '11:00', status: 'completed', _salonName: 'Salão Agenda', _serviceName: 'Manicure' }
  ]);
  await expect(page.locator('#ownerMetrics')).toBeVisible();
  await expect(page.locator('#ownerMetricTotal')).toHaveText('3');
  await expect(page.locator('#ownerMetricConfirmed')).toHaveText('2');
  await expect(page.locator('#ownerMetricReturning')).toHaveText('1');
});

test('owner can filter agenda by day and return to all appointments on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openOwnerApp(page, [
    { id: 'a1', _side: 'owner', customer_id: 'client-1', salon_id: 'salon-agenda', appointment_date: '2026-12-10', appointment_time: '09:00', status: 'accepted', _salonName: 'Salão Agenda', _serviceName: 'Tranças' },
    { id: 'a2', _side: 'owner', customer_id: 'client-2', salon_id: 'salon-agenda', appointment_date: '2026-12-11', appointment_time: '10:00', status: 'pending', _salonName: 'Salão Agenda', _serviceName: 'Manicure' }
  ]);
  await page.locator('[data-tab="bookings"]').click();
  await expect(page.locator('#ownerAgendaTools')).toBeVisible();
  await page.locator('#ownerAgendaDate').fill('2026-12-10');
  await expect(page.locator('#ownerAgendaSummary')).toContainText('1 marcação');
  await expect(page.locator('#bookingLists .booking-card')).toHaveCount(1);
  await page.locator('#ownerAgendaAll').click();
  await expect(page.locator('#bookingLists .booking-card')).toHaveCount(2);
  await expect(page.locator('#ownerAgendaSummary')).toContainText('Todos os dias');
});

test('agenda controls and business indicators fit narrow screens', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await openOwnerApp(page, [
    { id: 'a1', _side: 'owner', customer_id: 'client-1', salon_id: 'salon-agenda', appointment_date: '2026-12-10', appointment_time: '09:00', status: 'accepted', _salonName: 'Salão Agenda', _serviceName: 'Tranças' }
  ]);
  await page.locator('[data-tab="bookings"]').click();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow).toBe(false);
});

test('owner can export the selected agenda as a privacy-safe CSV', async ({ page }) => {
  await openOwnerApp(page, [
    { id: 'a1', _side: 'owner', customer_id: 'private-client-1', customer_phone: '841234567', salon_id: 'salon-agenda', appointment_date: '2026-12-10', appointment_time: '09:00:00', status: 'accepted', _salonName: 'Salão Agenda', _serviceName: 'Tranças' },
    { id: 'a2', _side: 'owner', customer_id: 'private-client-2', customer_phone: '821234567', salon_id: 'salon-agenda', appointment_date: '2026-12-11', appointment_time: '10:00:00', status: 'pending', _salonName: 'Salão Agenda', _serviceName: 'Manicure' }
  ]);
  await page.locator('[data-tab="bookings"]').click();
  await page.locator('#ownerAgendaDate').fill('2026-12-10');
  const downloadPromise = page.waitForEvent('download');
  await page.locator('#ownerAgendaExport').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('moz-saloes-agenda-2026-12-10.csv');
  const path = await download.path();
  const fs = require('node:fs');
  const csv = fs.readFileSync(path, 'utf8');
  expect(csv).toContain('Tranças');
  expect(csv).toContain('2026-12-10');
  expect(csv).not.toContain('private-client-1');
  expect(csv).not.toContain('841234567');
  expect(csv).not.toContain('Manicure');
});
