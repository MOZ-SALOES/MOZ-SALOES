const { test, expect } = require('@playwright/test');

test('installed app opens a dedicated interface rather than the public website', async ({ page }) => {
  await page.goto('/app.html');
  await expect(page).toHaveTitle(/MOZ SALÕES — Aplicação/);
  await expect(page.locator('.app-topbar')).toBeVisible();
  await expect(page.locator('#authPanel')).toBeVisible();
  await expect(page.locator('.app-tabbar')).toBeAttached();
  await expect(page.locator('#notificationDot')).toBeHidden();
  await expect(page.locator('#summaryNotifications')).toBeHidden();
  await expect(page.locator('header .main-nav')).toHaveCount(0);
  await expect(page.locator('#visitPublicSite')).toContainText('Visitar o site MOZ SALÕES');
  const app = await (await page.request.get('/app-shell.js')).text();
  expect(app).toContain("data-owner-action");
  expect(app).toContain("data-customer-action");
  expect(app).toContain("data-proposal-form");
  expect(app).toContain("user_notifications");
  expect(app).toContain("cacheKey('notifications'");
  expect(app).toContain("summary.hidden=true");
  expect(app).not.toContain("summaryNotifications').textContent=String(state.notifications.length)");
  expect(app).toContain("cacheKey('bookings'");
  expect(app).toContain("location.hash.replace");
  await expect(page.locator('#professionalToolsLink')).toHaveAttribute('data-go', 'tools');
  await expect(page.locator('#screen-tools')).toBeAttached();
  await expect(page.locator('#mozDivulgaLink')).toHaveAttribute('href', './moz-divulga.html');
  expect(app).toContain('calculateCommission');
  expect(app).toContain('calculateStock');
  expect(app).toContain('taskStorageKey');
});

test('app can show previously cached public profiles when the Supabase SDK is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('moz-app:directory:v1', JSON.stringify([{
      id: 'offline-salon', name: 'Salão Offline', description: 'Perfil guardado neste dispositivo',
      province: 'Maputo', city: 'Matola', status: 'active', provider_type: 'salon'
    }]));
    localStorage.setItem('moz-app:services:v1', '[]');
  });
  await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
  await page.route('https://unpkg.com/**', route => route.abort());
  await page.goto('/app.html');
  await expect(page.locator('#screen-explore')).toBeVisible();
  await expect(page.locator('#salonResults')).toContainText('Salão Offline');
  await expect(page.locator('#networkState')).toBeVisible();
});

test('signed-in users can read their cached notifications and appointments offline', async ({ page }) => {
  await page.addInitScript(() => {
    const user = { id: 'offline-user', email: 'ana@example.com', user_metadata: { full_name: 'Ana Offline' } };
    localStorage.setItem('sb-wxwbxvvjsgmsrukdfmzq-auth-token', JSON.stringify({ user }));
    localStorage.setItem('moz-app:profile:v1:offline-user', JSON.stringify({ id: user.id, full_name: 'Ana Offline', email: user.email, role: 'customer' }));
    localStorage.setItem('moz-app:owner-salons:v1:offline-user', '[]');
    localStorage.setItem('moz-app:bookings:v1:offline-user', JSON.stringify([{
      id: 'cached-booking', salon_id: 'cached-salon', service_id: null, customer_id: user.id,
      appointment_date: '2027-01-20', appointment_time: '10:00', status: 'accepted',
      _side: 'customer', _salonName: 'Salão Guardado', _serviceName: 'Atendimento'
    }]));
    localStorage.setItem('moz-app:notifications:v1:offline-user', JSON.stringify([{
      id: 'cached-notice', title: 'Marcação aceite', message: 'O teu pedido foi aceite.',
      created_at: '2026-12-06T08:00:00Z', read_at: null, notification_type: 'appointment_accepted'
    }]));
  });
  await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
  await page.route('https://unpkg.com/**', route => route.abort());
  await page.goto('/app.html');
  await expect(page.locator('#signedInArea')).toBeVisible();
  await expect(page.locator('#welcomeTitle')).toContainText('Ana');
  await page.locator('[data-tab="notifications"]').click();
  await expect(page.locator('#appNotifications')).toContainText('O teu pedido foi aceite.');
  await expect(page.locator('#notificationSyncState')).toContainText('Offline');
  await page.locator('[data-tab="bookings"]').click();
  await expect(page.locator('#bookingLists')).toContainText('Salão Guardado');
});

test('PWA installation launches the dedicated app and offline cache includes its shell', async ({ page }) => {
  const manifestResponse = await page.request.get('/app.webmanifest');
  expect(manifestResponse.ok()).toBeTruthy();
  const manifest = await manifestResponse.json();
  expect(manifest.start_url).toBe('./app.html');
  expect(manifest.display).toBe('standalone');
  const worker = await (await page.request.get('/sw.js')).text();
  expect(worker).toContain('moz-saloes-shell-v30');
  expect(worker).toContain("'./app.html'");
  expect(worker).toContain("'./app-shell.js'");
  expect(worker).toContain("'./app-shell.css'");
  const homepage = await (await page.request.get('/')).text();
  expect(homepage).toContain('href="./app.html" id="openDedicatedApp"');
});


test('both PWA entry points expose a valid maskable install icon', async ({ request }) => {
  for (const path of ['/manifest.webmanifest', '/app.webmanifest']) {
    const response = await request.get(path);
    expect(response.ok(), path + ' should be available').toBeTruthy();
    const manifest = await response.json();
    const icon = manifest.icons.find(item => item.purpose === 'maskable');
    expect(icon, path + ' should declare a maskable icon').toBeTruthy();
    expect(icon.src).toBe('./pwa-icon-maskable.svg');
    expect(icon.sizes).toBe('512x512');
    const iconResponse = await request.get('/pwa-icon-maskable.svg');
    expect(iconResponse.ok()).toBeTruthy();
    const svg = await iconResponse.text();
    expect(svg).toContain('viewBox="0 0 512 512"');
    expect(svg).toContain('<rect width="512" height="512"');
  }
});
