const { test, expect } = require('@playwright/test');

test('notification centre is highlighted without unread counters and includes push client', async ({ page }) => {
  await page.goto('/');
  const html = await (await page.request.get('/')).text();
  expect(html).toContain('id="ownerNotificationCenter"');
  expect(html).not.toContain('id="ownerNotificationCount"');
  expect(html).toContain('./push-config.js');
  expect(html).toContain('./push-notifications.js');
  const app = await (await page.request.get('/app.js')).text();
  expect(app).toContain("moz-saloes:notifications:v1:");
  expect(app).toContain("localStorage.setItem(cacheKey");
  const worker = await (await page.request.get('/sw.js')).text();
  expect(worker).toContain('moz-saloes-shell-v28');
  expect(worker).toContain("self.addEventListener('push'");
});

test('salon owners can propose another appointment time and customers can accept or reject it', async ({ page }) => {
  const app = await (await page.request.get('/app.js')).text();
  expect(app).toContain("status:'reschedule_proposed'");
  expect(app).toContain('proposed_appointment_date');
  expect(app).toContain('data-customer-proposal-action="accept"');
  expect(app).toContain('data-customer-proposal-action="reject"');
  const migration = await page.request.get('/supabase/migrations/20261206075616_booking_counterproposals_and_push_notifications.sql');
  expect(migration.ok()).toBeTruthy();
  const sql = await migration.text();
  expect(sql).toContain("'reschedule_proposed'");
  expect(sql).toContain('appointments_participant_update');
  expect(sql).toContain('guard_appointment_reschedule');
  expect(sql).toContain('and owner_response is null');
  expect(sql).toContain('and proposed_appointment_date is null');
  expect(sql).toContain('and proposed_appointment_time is null');
  expect(sql).toContain('sv.salon_id=appointments.salon_id');
  const hardening = await page.request.get('/supabase/migrations/20261206105738_harden_appointments_customer_insert_scope.sql');
  expect(hardening.ok()).toBeTruthy();
  const policy = await hardening.text();
  expect(policy).toContain('sv.salon_id = appointments.salon_id');
  expect(policy).toContain('appointments.owner_response is null');
  expect(policy).toContain('appointments.proposed_appointment_date is null');
  expect(policy).toContain('appointments.proposed_appointment_time is null');
});


test('booking counter-proposals stay disabled until production schema is migrated', async ({ page }) => {
  await page.goto('/');
  const scripts = await page.locator('script').evaluateAll(nodes => nodes.map(n => n.textContent || '').join('\n'));
  expect(scripts).toContain('MOZ_BOOKING_COUNTERPROPOSALS_ENABLED=false');
});
