const { test, expect } = require('@playwright/test');

test('public community renders real salon posts, paginates on demand and caches the result', async ({ page }) => {
  await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
  await page.route('https://unpkg.com/**', route => route.abort());
  await page.addInitScript(() => {
    let calls = 0;
    window.__socialQueryCount = 0;
    window.supabase = {
      createClient: () => ({
        from: () => {
          calls += 1;
          window.__socialQueryCount = calls;
          const query = {
            select() { return this; },
            order() { return this; },
            limit() { return this; },
            or() { return this; },
            then(resolve, reject) {
              const first = calls === 1;
              const rows = first
                ? Array.from({ length: 6 }, (_, index) => ({
                    id: 'post-' + index,
                    caption: 'Trabalho da comunidade ' + index,
                    created_at: '2026-12-14T10:0' + index + ':00Z',
                    image_path: 'owner/salon/posts/' + index + '.webp',
                    salons: { name: 'Salão Comunidade', province: 'Maputo', district: 'KaMpfumo' }
                  }))
                : [{
                    id: 'post-6',
                    caption: 'Mais um trabalho da comunidade',
                    created_at: '2026-12-14T09:00:00Z',
                    image_path: 'owner/salon/posts/6.webp',
                    salons: { name: 'Salão Comunidade', province: 'Maputo', district: 'KaMpfumo' }
                  }];
              return Promise.resolve({ data: rows, error: null }).then(resolve, reject);
            }
          };
          return query;
        },
        storage: { from: () => ({ getPublicUrl: path => ({ data: { publicUrl: 'https://images.example.test/' + path } }) }) }
      })
    };
  });
  await page.goto('/comunidade.html');
  await expect(page.locator('.card')).toHaveCount(6);
  await expect(page.locator('.card').first()).toContainText('Trabalho da comunidade 0');
  await expect(page.locator('.card').first()).toContainText('Salão Comunidade');
  await expect(page.locator('#more')).toBeVisible();
  await expect(page.locator('#feedStatus')).toContainText('6 publicação');
  await page.locator('#more').click();
  await expect(page.locator('.card')).toHaveCount(7);
  await expect(page.locator('.card').last()).toContainText('Mais um trabalho da comunidade');
  await expect(page.locator('#more')).toBeHidden();
  await expect.poll(() => page.evaluate(() => window.__socialQueryCount)).toBe(2);
  const cache = await page.evaluate(() => JSON.parse(localStorage.getItem('moz-community-feed:v1')));
  expect(cache.posts).toHaveLength(7);
  expect(cache.hasMore).toBe(false);
});

test('official homepage and PWA expose the community and account registration entry points', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('nav[aria-label="Navegação principal"] a[href="./comunidade.html"]').first()).toHaveAttribute('href', './comunidade.html');
  const worker = await (await page.request.get('/sw.js')).text();
  expect(worker).toContain("'./comunidade.html'");
  const sitemap = await (await page.request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('/comunidade.html');
  await page.goto('/comunidade.html');
  await expect(page.locator('a[href="./app.html?mode=register"]').first()).toBeVisible();
});

test('community registration link opens the app in create-account mode', async ({ page }) => {
  await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
  await page.route('https://unpkg.com/**', route => route.abort());
  await page.goto('/app.html?mode=register');
  await expect(page.locator('#authPanel')).toBeVisible();
  await expect(page.locator('#registerMode')).toHaveClass(/selected/);
  await expect(page.locator('#fullNameWrap')).toBeVisible();
  await expect(page.locator('#authSubmit')).toHaveText('Criar conta');
});

test('community discovers active salon profiles when no social posts exist yet', async ({ page }) => {
  await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
  await page.route('https://unpkg.com/**', route => route.abort());
  await page.addInitScript(() => {
    const queried = [];
    window.__communityTables = queried;
    window.supabase = {
      createClient: () => ({
        from: table => {
          queried.push(table);
          let cursorRequested = false;
          const query = {
            select() { return this; },
            eq() { return this; },
            order() { return this; },
            limit() { return this; },
            or() { cursorRequested = true; return this; },
            then(resolve, reject) {
              let data = [];
              if (table === 'salons') {
                const firstPage = !cursorRequested;
                data = firstPage
                  ? Array.from({ length: 6 }, (_, index) => ({
                      id: 'salon-' + index,
                      name: 'Salão activo ' + index,
                      description: 'Especialista em beleza na comunidade.',
                      created_at: '2026-12-14T08:0' + index + ':00Z',
                      province: 'Maputo',
                      district: 'KaMpfumo',
                      city: 'Maputo',
                      neighborhood: 'Central',
                      specialties: ['Tranças', 'Manicure'],
                      salon_images: index < 2 ? [{ image_path: 'salon-' + index + '/portfolio.webp', sort_order: 0 }] : []
                    }))
                  : [{
                      id: 'salon-6',
                      name: 'Salão activo 6',
                      description: 'Mais um perfil para descobrir.',
                      created_at: '2026-12-14T07:00:00Z',
                      province: 'Maputo',
                      district: 'KaMpfumo',
                      city: 'Maputo',
                      neighborhood: 'Central',
                      specialties: ['Pedicure'],
                      salon_images: []
                    }];
              }
              return Promise.resolve({ data, error: null }).then(resolve, reject);
            }
          };
          return query;
        },
        storage: { from: () => ({ getPublicUrl: path => ({ data: { publicUrl: 'https://images.example.test/' + path } }) }) }
      })
    };
  });
  await page.goto('/comunidade.html');
  await expect(page.locator('.card')).toHaveCount(6);
  await expect(page.locator('.card').first()).toContainText('Salão activo 0');
  await expect(page.locator('.card').first()).toContainText('Perfil público do directório');
  await expect(page.locator('#feedStatus')).toContainText('6 salões activos');
  await page.locator('#more').click();
  await expect(page.locator('.card')).toHaveCount(7);
  await expect(page.locator('.card').last()).toContainText('Salão activo 6');
  await expect(page.locator('#more')).toBeHidden();
  await page.locator('#refresh').click();
  await expect(page.locator('.card')).toHaveCount(6);
  await expect(page.locator('#feedStatus')).toContainText('6 salões activos');
  const cache = await page.evaluate(() => JSON.parse(localStorage.getItem('moz-community-feed:v1')));
  expect(cache.mode).toBe('salons');
  expect(cache.posts).toHaveLength(6);
  expect(await page.evaluate(() => window.__communityTables)).toEqual(['salon_posts', 'salons', 'salons', 'salon_posts', 'salons']);
});


test('community cards open and share the matching public salon profile', async ({ page }) => {
  await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
  await page.route('https://unpkg.com/**', route => route.abort());
  await page.addInitScript(() => {
    window.__sharedProfile = null;
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async payload => { window.__sharedProfile = payload; }
    });
    window.supabase = {
      createClient: () => ({
        from: () => ({
          select() { return this; },
          order() { return this; },
          limit() { return this; },
          then(resolve, reject) {
            return Promise.resolve({
              data: [{
                id: 'post-profile-1',
                caption: 'Novo trabalho',
                created_at: '2026-12-14T10:00:00Z',
                image_path: 'owner/salon/post.webp',
                salons: { id: 'salon-profile-123', name: 'Salão Perfil', province: 'Maputo', district: 'KaMpfumo' }
              }],
              error: null
            }).then(resolve, reject);
          }
        }),
        storage: { from: () => ({ getPublicUrl: path => ({ data: { publicUrl: 'https://images.example.test/' + path } }) }) }
      })
    };
  });
  await page.goto('/comunidade.html');
  const card = page.locator('.card').first();
  await expect(card.locator('a', { hasText: 'Ver perfil e serviços' })).toHaveAttribute('href', './?salao=salon-profile-123');
  await card.getByRole('button', { name: 'Partilhar salão' }).click();
  await expect(page.locator('#feedStatus')).toContainText('Perfil de Salão Perfil partilhado');
  const shared = await page.evaluate(() => window.__sharedProfile);
  expect(new URL(shared.url).searchParams.get('salao')).toBe('salon-profile-123');
  expect(shared.title).toContain('Salão Perfil');
});
