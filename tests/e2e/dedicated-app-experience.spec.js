const { test, expect } = require('./fixtures');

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
  expect(worker).toContain('moz-saloes-shell-v52');
  expect(worker).toContain("'./app.html'");
  expect(worker).toContain("'./app-shell.js'");
  expect(worker).toContain("'./app-shell.css'");
  const homepage = await (await page.request.get('/')).text();
  expect(homepage).toContain('href="./app.html" id="openDedicatedApp"');
});

test('social feed renders cached community posts offline without adding database traffic', async ({ page }) => {
  await page.addInitScript(() => {
    const user = { id: 'feed-customer', email: 'cliente@example.com', user_metadata: { full_name: 'Cliente Feed' } };
    localStorage.setItem('sb-wxwbxvvjsgmsrukdfmzq-auth-token', JSON.stringify({ user }));
    localStorage.setItem('moz-app:profile:v1:feed-customer', JSON.stringify({ id: user.id, full_name: 'Cliente Feed', email: user.email, role: 'customer' }));
    localStorage.setItem('moz-app:owner-salons:v1:feed-customer', '[]');
    localStorage.setItem('moz-app:public-feed:v1', JSON.stringify({
      updatedAt: Date.now(),
      hasMore: true,
      posts: [{
        id: 'cached-social-post',
        salon_id: 'cached-social-salon',
        salon_name: 'Salão da Comunidade',
        location: 'Matola, Maputo',
        caption: 'Novo trabalho partilhado com a comunidade.',
        created_at: '2026-12-13T10:00:00Z',
        image_url: ''
      }]
    }));
  });
  await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
  await page.route('https://unpkg.com/**', route => route.abort());
  await page.goto('/app.html');
  await expect(page.locator('#screen-home')).toBeVisible();
  await expect(page.locator('#socialFeedTitle')).toContainText('Publicações recentes');
  await expect(page.locator('#socialFeedList')).toContainText('Salão da Comunidade');
  await expect(page.locator('#socialFeedList')).toContainText('Novo trabalho partilhado');
  await expect(page.locator('#loadMoreFeed')).toBeVisible();
  await expect(page.locator('#socialFeedCompose')).toBeHidden();
  const app = await (await page.request.get('/app-shell.js')).text();
  expect(app).toContain("from('salon_posts')");
  expect(app).toContain("limit(6)");
  expect(app).toContain("moz-app:public-feed:v1");
  expect(app).toContain('compressSocialImage');
  expect(app).toContain("toBlob(resolve,'image/webp',attempt.quality)");
  expect(app).toContain("typeof window.createImageBitmap==='function'");
  expect(app).toContain("new Image()");
  expect(app).toContain("2*1024*1024");
});

test('active salon owners can open the in-app social post composer', async ({ page }) => {
  await page.addInitScript(() => {
    const user = { id: 'feed-owner', email: 'owner@example.com', user_metadata: { full_name: 'Dona do Salão' } };
    localStorage.setItem('sb-wxwbxvvjsgmsrukdfmzq-auth-token', JSON.stringify({ user }));
    localStorage.setItem('moz-app:profile:v1:feed-owner', JSON.stringify({ id: user.id, full_name: 'Dona do Salão', email: user.email, role: 'owner' }));
    localStorage.setItem('moz-app:owner-salons:v1:feed-owner', JSON.stringify([
      { id: 'owner-salon', owner_id: user.id, name: 'Salão da Dona', status: 'active' }
    ]));
  });
  await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
  await page.route('https://unpkg.com/**', route => route.abort());
  await page.goto('/app.html');
  await expect(page.locator('#socialFeedCompose')).toBeVisible();
  await page.locator('#openSocialPost').click();
  await expect(page.locator('#socialPostDialog')).toBeVisible();
  await expect(page.locator('#socialPostSalon')).toHaveValue('owner-salon');
});

test('social navigation remains clear, accessible and within the viewport on mobile and desktop', async ({ page }) => {
  await page.addInitScript(() => {
    const user = { id: 'nav-user', email: 'nav@example.com', user_metadata: { full_name: 'Utilizador MOZ' } };
    localStorage.setItem('sb-wxwbxvvjsgmsrukdfmzq-auth-token', JSON.stringify({ user }));
    localStorage.setItem('moz-app:profile:v1:nav-user', JSON.stringify({ id: user.id, full_name: 'Utilizador MOZ', email: user.email, role: 'customer' }));
    localStorage.setItem('moz-app:owner-salons:v1:nav-user', '[]');
  });
  await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
  await page.route('https://unpkg.com/**', route => route.abort());
  for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    await page.setViewportSize(viewport);
    await page.goto('/app.html');
    const nav = page.locator('#appTabBar');
    await expect(nav).toBeVisible();
    for (const [tab, label] of [['home', 'Início'], ['explore', 'Descobrir'], ['bookings', 'Marcações'], ['notifications', 'Avisos'], ['account', 'Conta']]) {
      await expect(nav.locator('[data-tab="' + tab + '"]')).toHaveAccessibleName(label);
      await expect(nav.locator('[data-tab="' + tab + '"]')).toBeVisible();
    }
    const bounds = await nav.boundingBox();
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(viewport.width + 1);
    await nav.locator('[data-tab="explore"]').click();
    await expect(page.locator('#screen-explore')).toBeVisible();
    await expect(nav.locator('[data-tab="explore"]')).toHaveAttribute('aria-current', 'page');
  }
});


test('app discovery cards open public profiles, offer direct WhatsApp contact and share safely', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('moz-app:directory:v1', JSON.stringify([{
      id: 'offline-salon', name: 'Salão Offline', description: 'Perfil guardado neste dispositivo',
      province: 'Maputo', city: 'Matola', status: 'active', provider_type: 'salon',
      phone: '841234567', whatsapp: '841234567'
    }]));
    localStorage.setItem('moz-app:services:v1', JSON.stringify([{
      id: 'service-offline', salon_id: 'offline-salon', name: 'Tranças', price: 500, active: true
    }]));
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async payload => { window.__sharedSalonPayload = payload; }
    });
  });
  await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
  await page.route('https://unpkg.com/**', route => route.abort());
  await page.goto('/app.html');
  await expect(page.locator('#screen-explore')).toBeVisible();
  const card = page.locator('.salon-card').filter({ hasText: 'Salão Offline' });
  await expect(card.locator('a.salon-profile-link')).toHaveAttribute('href', /\?salao=offline-salon$/);
  await expect(card.locator('a[href^="https://wa.me/"]')).toHaveAttribute('href', /https:\/\/wa\.me\/258841234567/);
  await expect(card).toContainText('Tranças');
  await card.getByRole('button', { name: 'Partilhar perfil' }).click();
  await expect.poll(() => page.evaluate(() => window.__sharedSalonPayload?.url || '')).toMatch(/\?salao=offline-salon$/);
  await expect.poll(() => page.evaluate(() => window.__sharedSalonPayload?.title)).toBe('Salão Offline');
});

test('both PWA entry points expose the branded maskable install icon', async ({ request }) => {
  for (const path of ['/manifest.webmanifest', '/app.webmanifest']) {
    const response = await request.get(path);
    expect(response.ok()).toBeTruthy();
    const manifest = await response.json();
    const icon = manifest.icons.find(item => item.purpose === 'maskable');
    expect(icon).toEqual(expect.objectContaining({
      src: './pwa-icon-maskable.svg',
      sizes: '512x512',
      type: 'image/svg+xml'
    }));
  }
  const iconResponse = await request.get('/pwa-icon-maskable.svg');
  expect(iconResponse.ok()).toBeTruthy();
  const svg = await iconResponse.text();
  expect(svg).toContain('viewBox="0 0 512 512"');
  expect(svg).toContain('>m e<');
  expect(svg).toContain('fill="#000000"');
});
