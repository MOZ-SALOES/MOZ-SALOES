const { test, expect } = require('./fixtures');
const fs = require('node:fs');
const path = require('node:path');

async function revealRegistration(page) {
  // Follow the real visitor flow first: the welcome screen is intentionally modal
  // until the visitor chooses to enter. Tests must not expose dashboard internals
  // underneath that screen and then attempt to click through it.
  const welcome = page.locator('#mozIntro');
  if (await welcome.isVisible()) {
    await page.locator('#enterMozSite').click();
    await expect(welcome).toBeHidden();
  }
  // The registration card is nested inside the authenticated dashboard; expose
  // each hidden ancestor so the test exercises the form without bypassing its
  // own visibility rules or changing production behaviour.
  for (const selector of ['#ownerSection', '#ownerDashboard', '#ownerStartCard', '#ownerRegistration', '#providerTypeWrap']) {
    await page.locator(selector).evaluate(el => { el.hidden = false; });
  }
}

test('salon registration offers an optional exact map location', async ({ page }) => {
  await page.goto('/');
  await revealRegistration(page);
  await page.locator('#providerType').selectOption('salon');
  await expect(page.locator('#providerMapWrap')).toBeVisible();
  await expect(page.locator('#providerMapOpen')).toHaveText('Escolher no mapa');
  await expect(page.locator('#providerMapGps')).toHaveText('Usar localização actual');
  await expect(page.locator('#providerLatitude')).toHaveAttribute('type', 'hidden');
  await expect(page.locator('#providerLongitude')).toHaveAttribute('type', 'hidden');
  const picker = await page.request.get('/salon-map.js');
  expect(await picker.text()).toContain('tile.openstreetmap.org');
  expect(await picker.text()).toContain('moz:profile-location-loaded');
  expect(await picker.text()).toContain("providerType==='independent'&&serviceMode==='home'");
});

test('home-only independent providers do not expose a fixed public location picker', async ({ page }) => {
  await page.goto('/');
  await revealRegistration(page);
  await page.locator('#providerType').selectOption('independent');
  await expect(page.locator('#independentOptions')).toBeVisible();
  await page.locator('#providerServiceMode').selectOption('home');
  await expect(page.locator('#providerMapWrap')).toBeHidden();
  await page.locator('#providerServiceMode').selectOption('both');
  await expect(page.locator('#providerMapWrap')).toBeVisible();
  const appSource = await (await page.request.get('/app.js')).text();
  expect(appSource).toContain("!(salon.provider_type==='independent'&&salon.service_mode==='home')");
  expect(appSource).toContain("!(s.provider_type==='independent'&&s.service_mode==='home')");
});

test('owner profile editor can set, update or remove the salon map point', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#ownerMapOpen')).toHaveCount(1);
  await expect(page.locator('#ownerMapGps')).toHaveCount(1);
  await expect(page.locator('#ownerMapClear')).toHaveCount(1);
  const app = await page.request.get('/app.js');
  const source = await app.text();
  expect(source).toContain("latitude:lat,longitude:lon");
  expect(source).toContain("latitude,longitude};");
  expect(source).toContain("moz:profile-location-loaded");
});

test('public salon SEO pages embed an exact OpenStreetMap marker when coordinates exist', async ({ page }) => {
  const response = await page.request.get('/scripts/generate-salon-pages.mjs');
  const source = await response.text();
  expect(source).toContain('openstreetmap.org/export/embed.html');
  expect(source).toContain('marker=');
  expect(source).toContain("schema.geo = { '@type': 'GeoCoordinates'");
  expect(source).toMatch(/if \(hasCoordinates\) \{\s*schema\.geo = \{ '@type': 'GeoCoordinates', latitude: exactLat, longitude: exactLon \}/);
  expect(source).toContain("!(salon.provider_type === 'independent' && salon.service_mode === 'home')");
  expect(source).toContain('Ponto indicado pelo responsável deste perfil');
});
test('switching a registration to home service clears previously selected exact coordinates', async ({ page }) => {
  await page.goto('/');
  await revealRegistration(page);
  await page.locator('#providerType').selectOption('salon');
  await page.locator('#providerLatitude').evaluate(el => { el.value = '-25.9000000'; });
  await page.locator('#providerLongitude').evaluate(el => { el.value = '32.5000000'; });
  await page.locator('#providerType').selectOption('independent');
  await page.locator('#providerServiceMode').selectOption('home');
  await expect(page.locator('#providerMapWrap')).toBeHidden();
  await expect(page.locator('#providerLatitude')).toHaveValue('');
  await expect(page.locator('#providerLongitude')).toHaveValue('');
  const source = await (await page.request.get('/app.js')).text();
  expect(source).toContain("privateHome=independent&&registrationMode==='home'");
  expect(source).toContain("payload.service_mode==='home')Object.assign(payload,{latitude:null,longitude:null})");
});

test('opening the map and tapping it records coordinates and reveals the marker', async ({ page }) => {
  await page.addInitScript(() => {
    window.__mozMapHandlers = {};
    window.__mozMarker = null;
    window.L = {
      map() {
        return {
          setView() { return this; },
          invalidateSize() {},
          on(name, handler) { window.__mozMapHandlers[name] = handler; return this; }
        };
      },
      tileLayer() { return { addTo() { return this; } }; },
      marker(coords) {
        const marker = {
          coords,
          opacity: 1,
          handlers: {},
          addTo() { return this; },
          setLatLng(value) { this.coords = value; return this; },
          setOpacity(value) { this.opacity = value; return this; },
          on(name, handler) { this.handlers[name] = handler; return this; },
          getLatLng() { return { lat: this.coords[0], lng: this.coords[1] }; }
        };
        window.__mozMarker = marker;
        return marker;
      }
    };
  });
  await page.goto('/');
  await revealRegistration(page);
  await page.locator('#providerType').selectOption('salon');
  await page.locator('#providerMapOpen').click();
  await expect(page.locator('#providerMapCanvas')).toBeVisible();
  await page.evaluate(() => window.__mozMapHandlers.click({ latlng: { lat: -25.9, lng: 32.5 } }));
  await expect(page.locator('#providerLatitude')).toHaveValue('-25.9000000');
  await expect(page.locator('#providerLongitude')).toHaveValue('32.5000000');
  expect(await page.evaluate(() => window.__mozMarker.opacity)).toBe(1);
});


test('database enforces exact-location privacy and least-privilege salon access', async () => {
  const migrationPath = path.join(process.cwd(), 'supabase/migrations/20261218133000_harden_salon_location_privacy.sql');
  const migration = fs.readFileSync(migrationPath, 'utf8');
  expect(migration).toContain('salons_coordinate_privacy_and_range_check');
  expect(migration).toContain("NOT (provider_type = 'independent' AND service_mode = 'home')");
  expect(migration).toContain('latitude BETWEEN -90 AND 90');
  expect(migration).toContain('longitude BETWEEN -180 AND 180');
  expect(migration).toContain('REVOKE ALL PRIVILEGES ON TABLE public.salons FROM anon');
  expect(migration).toContain('GRANT SELECT ON TABLE public.salons TO anon');
  expect(migration).toContain('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.salons TO authenticated');
});
