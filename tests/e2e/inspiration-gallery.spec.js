const { test, expect } = require('@playwright/test');

const mockSupabase = `
window.supabase = {
  createClient: () => ({
    from(table) {
      const builder = {
        select() { return this; },
        eq() { return this; },
        order() { return this; },
        limit() { return this; },
        then(resolve, reject) {
          const rows = {
            salons: [{ id: 'salon-1', name: 'Belle Studio', province: 'Maputo', district: 'KaMpfumo', neighborhood: 'Polana', status: 'active' }],
            salon_images: [
              { id: 'photo-1', salon_id: 'salon-1', image_path: 'portfolio/photo-1.jpg', caption: 'Tranças médias', sort_order: 1 },
              { id: 'photo-2', salon_id: 'salon-1', image_path: 'portfolio/photo-2.jpg', caption: 'Unhas francesas', sort_order: 2 }
            ],
            services: [
              { salon_id: 'salon-1', name: 'Tranças', category_id: 'cat-hair' },
              { salon_id: 'salon-1', name: 'Unhas francesas', category_id: 'cat-nails' }
            ],
            categories: [
              { id: 'cat-hair', name: 'Cabelo', slug: 'cabelo' },
              { id: 'cat-nails', name: 'Unhas', slug: 'unhas' }
            ]
          };
          return Promise.resolve({ data: rows[table] || [], error: null }).then(resolve, reject);
        }
      };
      return builder;
    },
    storage: { from: () => ({ getPublicUrl: path => ({ data: { publicUrl: 'https://images.example/' + path } }) }) }
  })
};
`;

test('inspiration gallery presents public salon work and profile links', async ({ page }) => {
  await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', route => route.fulfill({ contentType: 'application/javascript', body: mockSupabase }));
  await page.goto('/inspiracoes.html');
  await expect(page).toHaveTitle(/Inspirações de Beleza/i);
  await expect(page.locator('#gallery .work')).toHaveCount(2);
  await expect(page.locator('#gallery .work-title').first()).toHaveText('Tranças médias');
  await expect(page.locator('#gallery a.primary').first()).toHaveAttribute('href', /saloes\/belle-studio-salon-1/);
});

test('inspiration gallery saves favourites locally and restores them after reload', async ({ page }) => {
  await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', route => route.fulfill({ contentType: 'application/javascript', body: mockSupabase }));
  await page.goto('/inspiracoes.html');
  await page.locator('[data-save="photo-1"]').click();
  await expect(page.locator('[data-save="photo-1"]')).toContainText('Guardada');
  await page.locator('#savedTab').click();
  await expect(page.locator('#gallery .work')).toHaveCount(1);
  await page.reload();
  await page.locator('#savedTab').click();
  await expect(page.locator('#gallery .work')).toHaveCount(1);
  await expect(page.locator('#gallery .work-title')).toHaveText('Tranças médias');
});


test('saved inspirations can be shared as a public collection link', async ({ page }) => {
  await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', route => route.fulfill({ contentType: 'application/javascript', body: mockSupabase }));
  await page.addInitScript(() => { window.__sharedUrl = ''; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async value => { window.__sharedUrl = value; }, readText: async () => window.__sharedUrl } }); });
  await page.goto('/inspiracoes.html');
  await page.locator('[data-save="photo-1"]').click();
  await page.locator('[data-save="photo-2"]').click();
  await page.locator('#shareSaved').click();
  await expect(page.locator('#status')).toContainText('Link da tua selecção copiado');
  const sharedUrl = await page.evaluate(() => window.__sharedUrl);
  expect(sharedUrl).toContain('seleccao=photo-1%2Cphoto-2');
  await page.goto(sharedUrl);
  await expect(page.locator('#gallery .work')).toHaveCount(2);
  await expect(page.locator('#status')).toContainText('selecção de inspirações partilhada');
});

test('inspiration gallery filters by province, category and search', async ({ page }) => {
  await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', route => route.fulfill({ contentType: 'application/javascript', body: mockSupabase }));
  await page.goto('/inspiracoes.html');
  await page.locator('#province').selectOption('Maputo');
  await page.locator('#category').selectOption('cat-nails');
  await expect(page.locator('#gallery .work')).toHaveCount(1);
  await page.locator('#search').fill('francesas');
  await expect(page.locator('#gallery .work')).toHaveCount(1);
  await expect(page.locator('#gallery .work-title')).toHaveText('Unhas francesas');
});

test('inspiration gallery is discoverable from navigation and cached offline', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('a[href="./inspiracoes.html"]')).toBeAttached();
  const response = await page.request.get('/sw.js');
  const worker = await response.text();
  expect(worker).toContain('moz-saloes-shell-v40');
  expect(worker).toContain('./inspiracoes.html');
  const sitemap = await page.request.get('/sitemap.xml');
  expect(await sitemap.text()).toContain('/inspiracoes.html');
});
