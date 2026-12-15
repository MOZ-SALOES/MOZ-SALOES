const { test, expect } = require('@playwright/test');

test('public impact dashboard caches only aggregate indicators and refreshes on demand', async ({ page }) => {
  await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
  await page.route('https://unpkg.com/**', route => route.abort());
  await page.addInitScript(() => {
    window.__impactQueries = Number(localStorage.getItem('test-impact-queries') || 0);
    window.supabase = {
      createClient: () => ({
        from: table => {
          window.__impactQueries += 1;
          localStorage.setItem('test-impact-queries', String(window.__impactQueries));
          return {
            select() { return this; }, eq() { return this; }, order() { return this; },
            range() {
              const rows = table === 'salons'
                ? [{ id: 'salon-1', province: 'Maputo', provider_type: 'salon', created_at: new Date().toISOString() }]
                : [{ id: 'service-1', salon_id: 'salon-1', created_at: new Date().toISOString() }];
              return Promise.resolve({ data: rows, error: null });
            }
          };
        }
      })
    };
  });
  await page.goto('/moz-dados-impacto.html');
  await expect(page.locator('#metricsGrid')).toContainText('Salões activos');
  await expect(page.locator('#metricsGrid')).toContainText('1');
  await expect.poll(() => page.evaluate(() => window.__impactQueries.length)).toBe(2);
  const cached = await page.evaluate(() => JSON.parse(localStorage.getItem('moz-public-impact:v1')));
  expect(cached.snapshot).toEqual(expect.objectContaining({ activeSalons: 1, services: 1, provinceCount: 1 }));
  expect(JSON.stringify(cached)).not.toContain('salon-1');
  await page.reload();
  await expect(page.locator('#dataStatus')).toContainText('cache');
  await expect.poll(() => page.evaluate(() => window.__impactQueries.length)).toBe(2);
  await page.getByRole('button', { name: 'Actualizar dados' }).click();
  await expect.poll(() => page.evaluate(() => window.__impactQueries.length)).toBe(4);
});
