const { test, expect } = require('@playwright/test');

async function assertCommunityCards(page, expected, diagnostics) {
  await page.waitForFunction(() => {
    const status = document.querySelector('#feedStatus')?.textContent || '';
    return status !== 'A preparar publicações…' && status !== 'A carregar a comunidade…';
  }, null, { timeout: 10000 });
  const count = await page.locator('.card').count();
  if (count !== expected) {
    const status = await page.locator('#feedStatus').textContent();
    throw new Error(`Esperava ${expected} cartões, recebi ${count}. Estado: ${status}. Diagnóstico: ${diagnostics.join(' | ')}`);
  }
}

test('community search and province filters work locally without extra database requests', async ({ page }) => {
  const pageErrors=[];
  page.on('pageerror',error=>pageErrors.push(error.message));
  page.on('console',message=>{if(message.type()==='warning'||message.type()==='error')pageErrors.push(message.type()+': '+message.text());});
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
  await assertCommunityCards(page,3,pageErrors);
  await page.getByLabel('Filtrar por província').selectOption('Maputo');
  await expect(page.locator('.card')).toHaveCount(2);
  await page.getByLabel('Pesquisar salão, serviço ou publicação').fill('zizou');
  await assertCommunityCards(page,1,pageErrors);
  await expect(page.locator('.card').first()).toContainText('Barbearia Zizou');
  await expect.poll(() => page.evaluate(() => window.__communityQueryCount)).toBe(1);
  await page.getByLabel('Pesquisar salão, serviço ou publicação').fill('termo sem resultados');
  await expect(page.locator('.empty')).toContainText('Não encontrámos resultados');
  await expect.poll(() => page.evaluate(() => window.__communityQueryCount)).toBe(1);
  expect(pageErrors).toEqual([]);
});

test('signed-in members can like posts, follow salons and publish a comment', async ({ page }) => {
  const pageErrors=[];
  page.on('pageerror',error=>pageErrors.push(error.message));
  await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
  await page.route('https://unpkg.com/**', route => route.abort());
  await page.addInitScript(() => {
    let liked = false;
    let followed = false;
    const comments = [];
    window.__socialState = () => ({ liked, followed, comments: comments.length });
    window.supabase = {
      createClient: () => ({
        auth: { getSession: async () => ({ data: { session: { user: { id: 'member-1' } } }, error: null }) },
        from: table => {
          let action = 'select';
          let payload = null;
          const query = {
            select() { action = 'select'; return this; },
            eq() { return this; },
            order() { return this; },
            limit() { return this; },
            insert(value) { action = 'insert'; payload = value; return this; },
            delete() { action = 'delete'; return this; },
            then(resolve, reject) {
              let data = [];
              if (table === 'salon_posts') {
                data = [{
                  id: 'post-1', caption: 'Tranças feitas com cuidado',
                  created_at: '2026-12-15T10:00:00Z', image_path: 'posts/post-1.webp',
                  salons: { id: 'salon-1', name: 'Salão Comunidade', province: 'Maputo', district: 'KaMpfumo' }
                }];
              } else if (table === 'salon_post_likes') {
                if (action === 'insert') liked = true;
                if (action === 'delete') liked = false;
              } else if (table === 'salon_follows') {
                if (action === 'insert') followed = true;
                if (action === 'delete') followed = false;
              } else if (table === 'salon_post_comments') {
                if (action === 'insert') comments.push({ id: 'comment-' + comments.length, body: payload.body, created_at: '2026-12-15T10:05:00Z' });
                data = comments.slice();
              }
              return Promise.resolve({ data, error: null }).then(resolve, reject);
            }
          };
          return query;
        },
        rpc: async () => ({
          data: [{
            post_id: 'post-1', salon_id: 'salon-1',
            like_count: liked ? 1 : 0, comment_count: comments.length,
            viewer_liked: liked, viewer_follows: followed
          }],
          error: null
        }),
        storage: { from: () => ({ getPublicUrl: path => ({ data: { publicUrl: 'https://images.example.test/' + path } }) }) }
      })
    };
  });
  await page.goto('/comunidade.html');
  await expect(page.locator('.card')).toHaveCount(1);
  await page.getByRole('button', { name: /Gostar/ }).click();
  await expect(page.getByRole('button', { name: /Gostei/ })).toBeVisible();
  await page.getByRole('button', { name: '＋ Seguir salão' }).click();
  await expect(page.getByRole('button', { name: '✓ A seguir' })).toBeVisible();
  await page.getByRole('button', { name: 'Ver comentários' }).click();
  await page.getByLabel('Escrever comentário').fill('Trabalho muito bonito!');
  await page.getByRole('button', { name: 'Publicar comentário' }).click();
  await expect(page.locator('.comment-item')).toContainText('Trabalho muito bonito!');
  await expect.poll(() => page.evaluate(() => window.__socialState())).toEqual({ liked: true, followed: true, comments: 1 });
  expect(pageErrors).toEqual([]);
});

test('active directory profiles can be followed even before salons publish posts', async ({ page }) => {
  const pageErrors=[];
  page.on('pageerror',error=>pageErrors.push(error.message));
  await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
  await page.route('https://unpkg.com/**', route => route.abort());
  await page.addInitScript(() => {
    let followed = false;
    window.supabase = {
      createClient: () => ({
        auth: { getSession: async () => ({ data: { session: { user: { id: 'member-2' } } }, error: null }) },
        from: table => {
          let action = 'select';
          const query = {
            select() { return this; }, eq() { return this; }, order() { return this; }, limit() { return this; },
            insert() { action = 'insert'; return this; },
            then(resolve, reject) {
              let data = [];
              if (table === 'salons') data = [{
                id: 'salon-directory-1', name: 'Salão do Directório',
                description: 'Especialista em tranças e manicure.',
                created_at: '2026-12-15T08:00:00Z', province: 'Maputo',
                district: 'KaMpfumo', city: 'Maputo', neighborhood: 'Central',
                specialties: ['Tranças'], salon_images: []
              }];
              if (table === 'salon_follows' && action === 'insert') followed = true;
              return Promise.resolve({ data, error: null }).then(resolve, reject);
            }
          };
          return query;
        },
        rpc: async () => ({ data: [{ post_id: null, salon_id: 'salon-directory-1', like_count: 0, comment_count: 0, viewer_liked: false, viewer_follows: followed }], error: null }),
        storage: { from: () => ({ getPublicUrl: path => ({ data: { publicUrl: 'https://images.example.test/' + path } }) }) }
      })
    };
  });
  await page.goto('/comunidade.html');
  await expect(page.locator('.card')).toHaveCount(1);
  await expect(page.locator('.card')).toContainText('Perfil público do directório');
  await page.getByRole('button', { name: '＋ Seguir salão' }).click();
  await expect(page.getByRole('button', { name: '✓ A seguir' })).toBeVisible();
  expect(pageErrors).toEqual([]);
});
