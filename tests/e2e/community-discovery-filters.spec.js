const { test, expect } = require('@playwright/test');

test('community search and province filters work locally without extra database requests', async ({ page }) => {
  await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
  await page.route('https://unpkg.com/**', route => route.abort());
  await page.addInitScript(() => {
    window.__communityQueryCount = 0;
    window.supabase = {
      createClient: () => ({
        from: () => {
          window.__communityQueryCount += 1;
          return {
            select() { return this; }, order() { return this; }, limit() { return this; },
            then(resolve) {
              return Promise.resolve({ data: [
                { id: 'p1', caption: 'Tranças africanas', created_at: '2026-12-15T10:00:00Z', image_path: 'posts/p1.webp', salons: { id: 's1', name: 'Afriki Beauty', province: 'Maputo', district: 'KaMpfumo' } },
                { id: 'p2', caption: 'Manicure elegante', created_at: '2026-12-15T09:00:00Z', image_path: 'posts/p2.webp', salons: { id: 's2', name: 'Belle De Jour', province: 'Sofala', district: 'Beira' } },
                { id: 'p3', caption: 'Corte moderno', created_at: '2026-12-15T08:00:00Z', image_path: 'posts/p3.webp', salons: { id: 's3', name: 'Barbearia Zizou', province: 'Maputo', district: 'Matola' } }
              ], error: null }).then(resolve);
            }
          };
        },
        storage: { from: () => ({ getPublicUrl: path => ({ data: { publicUrl: 'https://images.example.test/' + path } }) }) }
      })
    };
  });
  await page.goto('/comunidade.html');
  await expect(page.locator('.card')).toHaveCount(3);
  await page.getByLabel('Filtrar por província').selectOption('Maputo');
  await expect(page.locator('.card')).toHaveCount(2);
  await page.getByLabel('Pesquisar salão, serviço ou publicação').fill('zizou');
  await expect(page.locator('.card')).toHaveCount(1);
  await expect(page.locator('.card').first()).toContainText('Barbearia Zizou');
  await expect.poll(() => page.evaluate(() => window.__communityQueryCount)).toBe(1);
  await page.getByLabel('Pesquisar salão, serviço ou publicação').fill('termo sem resultados');
  await expect(page.locator('.empty')).toContainText('Não encontrámos resultados');
  await expect.poll(() => page.evaluate(() => window.__communityQueryCount)).toBe(1);
});
