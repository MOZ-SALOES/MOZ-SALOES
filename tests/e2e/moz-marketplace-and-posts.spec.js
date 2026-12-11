const { test, expect } = require('@playwright/test');
const vm = require('node:vm');

test.describe('MOZ Mercado — segurança e experiência pública', () => {
  test('apresenta catálogo, filtros, comparação e proximidade em mobile', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/moz-mercado.html');
    await expect(page).toHaveTitle(/MOZ MERCADO/i);
    await expect(page.locator('h1')).toContainText('Preços comparados');
    await expect(page.locator('#search')).toBeVisible();
    await expect(page.locator('#category')).toBeVisible();
    await expect(page.locator('#province')).toBeVisible();
    await expect(page.locator('#sort')).toBeVisible();
    await expect(page.locator('#nearMe')).toBeVisible();
    await expect(page.locator('#compareBox')).toBeHidden();
    await expect(page.locator('#sellerStoreViewer')).toBeAttached();
    await expect(page.locator('#sellerStoreViewer')).toBeHidden();
    await expect(page.locator('#productPhotoViewer')).toBeAttached();
    await expect(page.locator('#productPhotoViewer')).toBeHidden();
    const overflow = await page.locator('body').evaluate(el => ({
      client: document.documentElement.clientWidth,
      scroll: document.documentElement.scrollWidth
    }));
    expect(overflow.scroll).toBeLessThanOrEqual(overflow.client + 1);
  });

  test('exige foto, preço, categoria e localização para anunciar', async ({ page }) => {
    await page.goto('/moz-mercado.html');
    await expect(page.locator('#productImage')).toHaveAttribute('required', '');
    await expect(page.locator('#price')).toHaveAttribute('required', '');
    await expect(page.locator('#listingCategory')).toHaveAttribute('required', '');
    await expect(page.locator('#sellerProvince')).toHaveAttribute('required', '');
    await expect(page.locator('#sellerDistrict')).toHaveAttribute('required', '');
    await expect(page.locator('#sellerNeighborhood')).toHaveAttribute('required', '');
    await expect(page.locator('#confirmBeauty')).toHaveAttribute('required', '');
    await expect(page.locator('#productImage')).toHaveAttribute('accept', 'image/jpeg,image/png,image/webp');
    await expect(page.locator('#productImage')).toHaveJSProperty('multiple', true);
    await expect(page.locator('#productImage')).toHaveAttribute('multiple', '');
    await expect(page.locator('#productImage')).toHaveAttribute('accept', 'image/jpeg,image/png,image/webp');
    await expect(page.locator('#description')).toHaveAttribute('maxlength', '1200');
  });

  test('apenas categorias profissionais de beleza são disponibilizadas', async ({ page }) => {
    await page.goto('/moz-mercado.html');
    const source = await page.request.get('/moz-mercado.html');
    const html = await source.text();
    for (const category of ['Cabelos e perucas','Tranças e extensões','Cosméticos e maquilhagem','Unhas e manicure','Barbearia','Equipamentos e mobiliário de salão','Utensílios e acessórios profissionais']) {
      expect(html).toContain(category);
    }
    expect(html).toContain("status:'pending'");
    expect(html).toContain(".eq('status','approved')");
    expect(html).toContain("createSignedUrl(path,3600)");
    expect(html).toContain("navigator.geolocation.getCurrentPosition");
    expect(html).toContain("data-compare");
    expect(html).toContain("beauty_marketplace_reports");
    expect(html).toContain(".in('salon_id',salons.map(s=>s.id))");
  });

  test('as políticas da base limitam anúncios públicos aos aprovados e vendedores aos seus salões', async ({ page }) => {
    const [response, policies, storage, privileges] = await Promise.all([
      page.request.get('/supabase/migrations/20261206115001_salon_posts_and_beauty_marketplace.sql'),
      page.request.get('/supabase/migrations/20261206115007_consolidate_marketplace_rls_and_indexes.sql'),
      page.request.get('/supabase/migrations/20261206115017_fix_marketplace_storage_path_policy.sql'),
      page.request.get('/supabase/migrations/20261206115023_marketplace_column_privileges.sql')
    ]);
    expect(response.ok() && policies.ok() && storage.ok() && privileges.ok()).toBeTruthy();
    const [sql, policySql, storageSql, privilegeSql] = await Promise.all([response.text(), policies.text(), storage.text(), privileges.text()]);
    expect(sql).toContain('alter table public.beauty_marketplace_listings enable row level security');
    expect(sql).toContain("status='approved'");
    expect(sql).toContain("owner_id=(select auth.uid())");
    expect(sql).toContain("s.owner_id=(select auth.uid()) and s.status='active'");
    expect(sql).toContain('alter table public.beauty_marketplace_reports enable row level security');
    expect(sql).toContain("file_size_limit=5242880");
    expect(sql).toContain("array['image/jpeg','image/png','image/webp']");
    expect(sql).toContain("image_path like ((select auth.uid())::text || '/' || salon_id::text || '/posts/%')");
    expect(sql).toContain("image_path like ((select auth.uid())::text || '/%')");
    expect(policySql).toContain('create policy beauty_marketplace_authenticated_read');
    expect(policySql).toContain('create policy beauty_marketplace_update');
    expect(policySql).toContain('beauty_marketplace_reports_reporter_id_idx');
    expect(storageSql).toContain('l.image_path=storage.objects.name');
    expect(storageSql).toContain('for select to anon');
    expect(privilegeSql).toContain('revoke select on public.beauty_marketplace_listings from anon, authenticated, public');
    expect(privilegeSql).toContain('grant select (');
    expect(privilegeSql).not.toContain('owner_id,');
  });

  test('JavaScript do mercado, painel e gerador compila sem erros de sintaxe', async ({ page }) => {
    const paths = ['/moz-mercado.html','/app.js','/scripts/generate-salon-pages.mjs'];
    for (const path of paths) {
      const response = await page.request.get(path);
      expect(response.ok(), path).toBeTruthy();
      const source = await response.text();
      if (path.endsWith('.html')) {
        const scripts = await page.evaluate(html => {
          const documentFromSource = new DOMParser().parseFromString(html, 'text/html');
          return [...documentFromSource.querySelectorAll('script')]
            .filter(node => !node.hasAttribute('src'))
            .map(node => node.textContent || '')
            .filter(code => code.trim());
        }, source);
        expect(scripts.length, 'mercado deve conter JavaScript inline').toBeGreaterThan(0);
        for (const code of scripts) expect(() => new vm.Script(code)).not.toThrow();
      } else {
        const parseable = path.endsWith('.mjs') ? source.replace(/^import .*;[ \\t]*$/gm, '') : source;
        expect(() => new vm.Script(parseable, { filename: path })).not.toThrow();
      }
    }
  });

  test('publicações têm galeria separada e não substituem capa nem fotografia de perfil', async ({ page }) => {
    const [home, app, generator, dedicatedApp, appShell] = await Promise.all([
      page.request.get('/index.html'),
      page.request.get('/app.js'),
      page.request.get('/scripts/generate-salon-pages.mjs'),
      page.request.get('/app.html'),
      page.request.get('/app-shell.js')
    ]);
    expect(home.ok() && app.ok() && generator.ok() && dedicatedApp.ok() && appShell.ok()).toBeTruthy();
    const [html, js, gen, appHtml, shellJs] = await Promise.all([home.text(), app.text(), generator.text(), dedicatedApp.text(), appShell.text()]);
    expect(html).toContain('id="ownerPostsSettings"');
    expect(html).toContain('id="ownerPostsForm"');
    expect(html).toContain('id="ownerPostsList"');
    expect(js).toContain("from('salon_posts').insert");
    expect(js).toContain("from('salon_posts').delete");
    expect(gen).toContain('id="salonPostsSection"');
    expect(gen).toContain('const cover = photos[0]');
    expect(gen).toContain('gallery + postsSection');
    expect(gen).toContain('salon_posts?select=id,image_path,caption,created_at');
    expect(appHtml).toContain('Explorar MOZ MERCADO');
    expect(appHtml).toContain('Publicações do teu salão');
    expect(shellJs).toContain('Ver perfil e publicações');
    expect(shellJs).toContain('salonPublicProfilePath');
    const appToolsCards = await page.evaluate(source => { const doc = new DOMParser().parseFromString(source, 'text/html'); return [...doc.querySelectorAll('#screen-tools > article.app-card')].map(card => card.textContent); }, appHtml);
    expect(appToolsCards.some(text => text.includes('MOZ MERCADO'))).toBeTruthy();
    expect(appToolsCards.some(text => text.includes('Publicações do teu salão'))).toBeTruthy();
  });
  test('pré-visualiza várias fotografias e rejeita mais de oito imagens', async ({ page }) => {
    await page.goto('/moz-mercado.html');
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jB3sAAAAASUVORK5CYII=', 'base64');
    const files = [1, 2, 3].map(number => ({ name: 'produto-' + number + '.png', mimeType: 'image/png', buffer: png }));
    await page.locator('#productImage').setInputFiles(files);
    await expect(page.locator('#imagePreview figure')).toHaveCount(3);
    await expect(page.locator('#imagePreview figcaption').first()).toHaveText('Fotografia de capa');
    await expect(page.locator('#imagePreview figcaption').nth(1)).toHaveText('Fotografia 2');
    await page.locator('#productImage').setInputFiles(Array.from({ length: 9 }, (_, index) => ({
      name: 'produto-' + index + '.png', mimeType: 'image/png', buffer: png
    })));
    await expect(page.locator('#formStatus')).toContainText('até 8 fotografias');
    await expect(page.locator('#imagePreview figure')).toHaveCount(0);
  });

  test('produtos suportam galerias até oito fotografias e revisão de todas as imagens', async ({ page }) => {
    await page.goto('/moz-mercado.html');
    const html = await (await page.request.get('/moz-mercado.html')).text();
    expect(html).toContain('multiple required');
    expect(html).toContain('files.length>8');
    expect(html).toContain('image_paths:paths.slice(1)');
    expect(html).toContain('openProductGallery');
    expect(html).toContain('data-seller-store');
    expect(html).toContain('openSellerStore');
    expect(html).toContain('Produtos de '+ '');
    expect(html).toContain('closeSellerStore');
    expect(html).toContain('photoViewerNext');
    expect(html).toContain('row.photoUrls.slice(1)');
    const migrationResponse = await page.request.get('/supabase/migrations/20261211230000_marketplace_multiple_product_photos.sql');
    expect(migrationResponse.ok()).toBeTruthy();
    const migration = await migrationResponse.text();
    expect(migration).toContain('add column if not exists image_paths text[]');
    expect(migration).toContain('cardinality(image_paths)<=7');
    expect(migration).toContain('storage.objects.name=any(l.image_paths)');
    expect(migration).toContain('image_paths, province');
    expect(migration).toContain('not like ((select auth.uid())::text || \'/\' || id::text || \'/%\')');
  });



});