const { test, expect } = require('@playwright/test');

test('following feed loads posts from followed salons with bounded queries', async ({ page }) => {
  await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
  await page.route('https://unpkg.com/**', route => route.abort());
  await page.addInitScript(() => {
    window.__communityCalls = [];
    window.supabase = {
      createClient: () => ({
        auth: { getSession: async () => ({ data: { session: { user: { id: 'member-following-1' } } }, error: null }) },
        from: table => {
          let followsFilter = false;
          let followedIds = [];
          const query = {
            select() { return this; },
            eq() { return this; },
            order() { return this; },
            limit() { return this; },
            in(column, values) { followsFilter = true; followedIds = values; return this; },
            or() { return this; },
            then(resolve, reject) {
              window.__communityCalls.push({ table, followsFilter, followedIds });
              let data = [];
              if (table === 'salon_follows') data = [{ salon_id: 'salon-followed-1' }];
              if (table === 'salon_posts' && followsFilter) data = [{
                id: 'post-followed-1',
                caption: 'Publicação exclusiva do salão seguido',
                created_at: '2026-12-15T11:00:00Z',
                image_path: 'posts/followed.webp',
                salons: { id: 'salon-followed-1', name: 'Salão Seguido', province: 'Maputo', district: 'KaMpfumo' }
              }];
              if (table === 'salon_posts' && !followsFilter) data = [{
                id: 'post-discover-1',
                caption: 'Publicação geral para descobrir',
                created_at: '2026-12-15T10:00:00Z',
                image_path: 'posts/discover.webp',
                salons: { id: 'salon-other-1', name: 'Outro Salão', province: 'Sofala', district: 'Beira' }
              }];
              return Promise.resolve({ data, error: null }).then(resolve, reject);
            }
          };
          return query;
        },
        rpc: async () => ({ data: [], error: null }),
        storage: { from: () => ({ getPublicUrl: path => ({ data: { publicUrl: 'https://images.example.test/' + path } }) }) }
      })
    };
  });
  await page.goto('/comunidade.html');
  await expect(page.locator('.card')).toHaveCount(1);
  await expect(page.locator('.card').first()).toContainText('Publicação geral para descobrir');
  await page.getByRole('button', { name: 'A seguir' }).click();
  await expect(page.locator('.card')).toHaveCount(1);
  await expect(page.locator('.card').first()).toContainText('Publicação exclusiva do salão seguido');
  await expect.poll(() => page.evaluate(() => window.__communityCalls.map(call => call.table))).toEqual([
    'salon_posts', 'salon_follows', 'salon_posts'
  ]);
  const followingQuery = await page.evaluate(() => window.__communityCalls.find(call => call.table === 'salon_posts' && call.followsFilter));
  expect(followingQuery.followedIds).toEqual(['salon-followed-1']);
});

test('anonymous visitors are asked to sign in before opening the following feed', async ({ page }) => {
  await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
  await page.route('https://unpkg.com/**', route => route.abort());
  await page.addInitScript(() => {
    window.__followQueries = 0;
    window.supabase = {
      createClient: () => ({
        auth: { getSession: async () => ({ data: { session: null }, error: null }) },
        from: table => ({
          select() { return this; }, order() { return this; }, limit() { return this; },
          then(resolve) {
            if (table === 'salon_follows') window.__followQueries += 1;
            const data = table === 'salon_posts' ? [{
              id: 'post-public-1', caption: 'Publicação pública',
              created_at: '2026-12-15T10:00:00Z', image_path: 'posts/public.webp',
              salons: { id: 'salon-public-1', name: 'Salão Público', province: 'Maputo', district: 'KaMpfumo' }
            }] : [];
            return Promise.resolve({ data, error: null }).then(resolve);
          }
        }),
        rpc: async () => ({ data: [], error: null }),
        storage: { from: () => ({ getPublicUrl: path => ({ data: { publicUrl: 'https://images.example.test/' + path } }) }) }
      })
    };
  });
  await page.goto('/comunidade.html');
  await expect(page.locator('.card')).toHaveCount(1);
  await page.getByRole('button', { name: 'A seguir' }).click();
  await expect(page.locator('#feedStatus')).toContainText('Entra na tua conta');
  await expect.poll(() => page.evaluate(() => window.__followQueries)).toBe(0);
});
