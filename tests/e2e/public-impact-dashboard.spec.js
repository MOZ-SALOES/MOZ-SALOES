const { test, expect } = require('@playwright/test');

async function mockSupabase(page, shouldFail = false) {
  await page.route('**/*supabase-js@2*', route => route.fulfill({
    status: 200,
    contentType: 'application/javascript',
    body: shouldFail
      ? `window.supabase = { createClient: () => ({ from: () => ({
          select() { return this; },
          eq() { return this; },
          order() { return this; },
          range() { return Promise.resolve({ data: null, error: { message: 'permission denied' } }); }
        }) }) };`
      : `window.__impactClientCreated = false; window.supabase = { createClient: () => (window.__impactClientCreated = true, { from: (table) => ({
          select() { return this; },
          eq() { return this; },
          order() { return this; },
          range() {
            const recent = new Date(Date.now() - 86400000).toISOString();
            const salons = [
              { id: 's1', province: 'Maputo Cidade', provider_type: 'salon', created_at: recent },
              { id: 's2', province: 'Maputo Cidade', provider_type: 'independent', created_at: '2026-01-01T00:00:00Z' },
              { id: 's3', province: 'Sofala', provider_type: 'salon', created_at: '2026-01-01T00:00:00Z' }
            ];
            const services = [
              { id: 'v1', salon_id: 's1', created_at: recent },
              { id: 'v2', salon_id: 's1', created_at: '2026-01-01T00:00:00Z' },
              { id: 'v3', salon_id: 's2', created_at: recent }
            ];
            return Promise.resolve({ data: table === 'salons' ? salons : services, error: null });
          }
        }) }) };`
  }));
}

test('public impact dashboard shows aggregated live directory indicators', async ({ page }) => {
  await mockSupabase(page);
  await page.goto('/moz-dados-impacto.html');
  await expect(page.locator('#dataStatus')).toContainText('carregados com sucesso');
  await expect(page.locator('#metricsGrid')).toContainText('Salões activos');
  await expect(page.locator('#metricsGrid')).toContainText('2');
  await expect(page.locator('#metricsGrid')).toContainText('Profissionais independentes');
  await expect(page.locator('#metricsGrid')).toContainText('3');
  await expect(page.locator('#provinceList')).toContainText('Maputo Cidade');
  await expect(page.locator('#provinceList')).toContainText('Sofala');
  await expect(page.locator('#activityGrid')).toContainText('Novos perfis activos');
  await expect(page.locator('#updatedAt')).toContainText('Actualizado em');
});

test('impact dashboard does not invent zero values when public data is unavailable', async ({ page }) => {
  await mockSupabase(page, true);
  await page.goto('/moz-dados-impacto.html');
  await expect(page.locator('#dataStatus')).toContainText('Não foi possível confirmar');
  await expect(page.locator('#loadError')).toContainText('permission denied');
  await expect(page.locator('#metricsGrid')).toContainText('Indicadores temporariamente indisponíveis');
});

test('public impact dashboard queries only public aggregate source fields', async ({ page }) => {
  const response = await page.request.get('/moz-dados-impacto.html');
  expect(response.ok()).toBeTruthy();
  const html = await response.text();
  expect(html).toContain("allRows('salons','id,province,provider_type,created_at'");
  expect(html).toContain("allRows('services','id,salon_id,created_at'");
  expect(html).toContain('page<10');
  expect(html).toContain('activeSalonIds.has(service.salon_id)');
  const homepage = await (await page.request.get('/')).text();
  expect(homepage).toContain('href="./moz-dados-impacto.html">Dados e impacto público</a>');
  expect(html).not.toContain("from('appointments')");
  expect(html).not.toContain('contact_phone');
  expect(html).not.toContain('owner_id');
});

test('recent aggregate cache avoids repeat Supabase reads', async ({ page }) => {
  await page.addInitScript(() => {
    if (location.origin === 'null') return;
    localStorage.setItem('moz-public-impact:v1', JSON.stringify({
      savedAt: Date.now(),
      snapshot: {
        activeSalons: 7, independent: 2, services: 14, provinceCount: 1,
        provinces: [{ name: 'Maputo Cidade', total: 9 }],
        newProfiles: 3, newServices: 5
      }
    }));
  });
  await mockSupabase(page);
  await page.goto('/moz-dados-impacto.html');
  await expect(page.locator('#dataStatus')).toContainText('cache');
  await expect(page.locator('#metricsGrid')).toContainText('7');
  expect(await page.evaluate(() => window.__impactClientCreated)).toBe(false);
});

test('manual refresh bypasses a recent cache and reloads public aggregates', async ({ page }) => {
  await page.addInitScript(() => {
    if (location.origin === 'null') return;
    localStorage.setItem('moz-public-impact:v1', JSON.stringify({
      savedAt: Date.now(),
      snapshot: {
        activeSalons: 99, independent: 9, services: 99, provinceCount: 1,
        provinces: [{ name: 'Cache antiga', total: 108 }],
        newProfiles: 9, newServices: 9
      }
    }));
  });
  await mockSupabase(page);
  await page.goto('/moz-dados-impacto.html');
  await expect(page.locator('#dataStatus')).toContainText('cache');
  await page.locator('#refreshMetrics').click();
  await expect(page.locator('#dataStatus')).toContainText('carregados com sucesso');
  await expect(page.locator('#provinceList')).toContainText('Maputo Cidade');
  await expect(page.locator('#provinceList')).not.toContainText('Cache antiga');
  expect(await page.evaluate(() => window.__impactClientCreated)).toBe(true);
});
