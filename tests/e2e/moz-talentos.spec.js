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
            salons: [
              { id: 'talento-1', name: 'Ana Tranças', description: 'Especialista em tranças e penteados.', province: 'Maputo Cidade', district: 'KaMpfumo', neighborhood: 'Polana', provider_type: 'independent', specialties: ['Tranças'], status: 'active' },
              { id: 'salon-2', name: 'Studio Beleza', description: 'Serviços de beleza.', province: 'Maputo Província', district: 'Matola', neighborhood: 'Matola', provider_type: 'salon', specialties: ['Unhas'], status: 'active' }
            ],
            services: [
              { salon_id: 'talento-1', name: 'Tranças', active: true },
              { salon_id: 'salon-2', name: 'Manicure', active: true }
            ],
            salon_images: [
              { salon_id: 'talento-1', image_path: 'talento-1/foto.jpg', sort_order: 1 }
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

test('MOZ Talentos presents active independent professionals and salons from public directory data', async ({ page }) => {
  await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', route => route.fulfill({ contentType: 'application/javascript', body: mockSupabase }));
  await page.goto('/moz-talentos.html');
  await expect(page).toHaveTitle(/MOZ TALENTOS/i);
  await expect(page.locator('.talent')).toHaveCount(2);
  await expect(page.locator('.talent').first()).toContainText('Ana Tranças');
  await expect(page.locator('.talent').first()).toContainText('Profissional independente');
  await expect(page.locator('.talent').first().locator('img')).toHaveAttribute('src', 'https://images.example/talento-1/foto.jpg');
  await expect(page.locator('.talent').first().locator('a.btn')).toHaveAttribute('href', /ana-trancas-talento-1/);
});

test('MOZ Talentos filters by specialty, province and profile type', async ({ page }) => {
  await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', route => route.fulfill({ contentType: 'application/javascript', body: mockSupabase }));
  await page.goto('/moz-talentos.html');
  await page.locator('#search').fill('tranças');
  await expect(page.locator('.talent')).toHaveCount(1);
  await page.locator('#search').fill('');
  await page.locator('#province').selectOption('Maputo Província');
  await expect(page.locator('.talent')).toHaveCount(1);
  await expect(page.locator('.talent').first()).toContainText('Studio Beleza');
  await page.locator('#province').selectOption('');
  await page.locator('#kind').selectOption('independent');
  await expect(page.locator('.talent')).toHaveCount(1);
  await expect(page.locator('.talent').first()).toContainText('Ana Tranças');
});

test('MOZ Talentos is discoverable and included in offline navigation and sitemap', async ({ page }) => {
  await page.goto('/');
  await page.locator('#enterMozSite').click();
  await expect(page.locator('#mozIntro')).toBeHidden();
  await page.locator('#mozToolsMenu > summary').click();
  await expect(page.locator('#mozToolsMenu a[href="./moz-talentos.html"]')).toBeVisible();
  const worker = await (await page.request.get('/sw.js')).text();
  expect(worker).toContain('moz-saloes-shell-v37');
  expect(worker).toContain("'./moz-talentos.html'");
  const sitemap = await (await page.request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('/moz-talentos.html');
});
