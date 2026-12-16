const { test, expect } = require('@playwright/test');

test('homepage opens and exposes the main directory controls', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/MOZ SALÕES/i);
  await expect(page.locator('#q')).toBeVisible();
  await expect(page.locator('#searchBtn')).toBeVisible();
  await expect(page.locator('#province')).toBeAttached();
  await expect(page.locator('#category')).toBeAttached();
});

test('account and salon registration entry points exist', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#ownerNav')).toBeAttached();
  await expect(page.locator('#publishSalonNav')).toBeAttached();
});

test('help centre is present without submitting forms or changing data', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#mozHelp')).toBeAttached();
  await expect(page.locator('#mozHelpLauncher')).toBeAttached();
});

test('booking flow explains published price and pending confirmation', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#bookingTransparency')).toBeAttached();
  await expect(page.locator('#bookingTransparency')).toContainText('não cobra taxa pela marcação');
  await expect(page.locator('#bookingTransparency')).toContainText('preço final');
});

test('partnership section uses formal commercial language', async ({ page }) => {
  await page.goto('/');
  const partnerships = page.locator('#mozPartners');
  await expect(partnerships).toContainText('Patrocínio comercial');
  await expect(partnerships).toContainText('Não são solicitados donativos');
  await expect(partnerships).not.toContainText('Patrocinadores e apoiantes');
});

test('owner service catalogue allows prices to be published as consultation-only', async ({ page }) => {
  await page.goto('/');
  const prices = page.locator('#ownerServiceSlots .owner-service-price');
  await expect(prices).toHaveCount(5);
  for (let i = 0; i < 5; i++) await expect(prices.nth(i)).not.toHaveAttribute('required', '');
  await expect(prices.first()).toHaveAttribute('placeholder', 'Deixa vazio para sob consulta');
  const response = await page.request.get('/app.js');
  expect(response.ok()).toBeTruthy();
  const source = await response.text();
  expect(source).toContain("price_mzn:x.raw===''?null:Number(x.raw)");
  expect(source).toContain("x.raw!==''&&(!Number.isFinite(Number(x.raw))||Number(x.raw)<0)");
  expect(source).toContain("raw.trim()===''?null:Number(raw)");
  expect(source).toContain("Preço em MT (deixa vazio para sob consulta):");
});

test('portfolio photo controls share one delegated click handler', async ({ page }) => {
  await page.goto('/');
  const response = await page.request.get('/app.js');
  expect(response.ok()).toBeTruthy();
  const source = await response.text();
  const matches = source.split("$('ownerSettingsPhotoList').addEventListener('click'").length - 1;
  expect(matches).toBe(1);
  expect(source).toContain('if(photos.length>8)');
  expect(source).toContain('const prepared=await optimisePortfolioImage(file)');
  expect(source).toContain('Não foi possível reverter todos os registos de fotografias');
  expect(source).toContain('const prepared=await optimisePortfolioImage(photo)');
  expect(source).toContain('let profileSaved=false');
  expect(source).toContain('Perfil actualizado, mas não foi possível concluir o envio das fotografias:');
  expect(source).toContain('async function removeSalonImageStorageObject(path)');
  expect(source).toContain('Fotografia removida do perfil, mas o ficheiro não pôde ser eliminado do armazenamento:');
});

test('directory includes private profile reporting and cloud-favourites guidance', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#favoritesSyncStatus')).toBeAttached();
  await expect(page.locator('#favoritesSyncStatus')).toContainText('sincronizar');
  await expect(page.locator('#salonReportDialog')).toBeAttached();
  await expect(page.locator('#salonReportForm')).toBeAttached();
  await expect(page.locator('#salonReportReason')).toContainText('Informação falsa ou enganosa');
});

test('appointment reference codes are stable and readable', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#bookingForm')).toBeAttached();
  const reference = await page.evaluate(() =>
    window.appointmentReference('12345678-1234-1234-1234-123456789abc')
  );
  expect(reference).toBe('MZ-1234567812');
});


test('installable PWA exposes its manifest and offline fallback', async ({ page }) => {
  await page.goto('/');
  const manifestLink = page.locator('link[rel="manifest"]');
  await expect(manifestLink).toHaveAttribute('href', './manifest.webmanifest');
  const manifestResponse = await page.request.get('/manifest.webmanifest');
  expect(manifestResponse.ok()).toBeTruthy();
  const manifest = await manifestResponse.json();
  expect(manifest.name).toContain('MOZ SALÕES');
  expect(manifest.display).toBe('standalone');
  const offlineResponse = await page.request.get('/offline.html');
  expect(offlineResponse.ok()).toBeTruthy();
  await expect(page.locator('body')).toContainText('MOZ SALÕES');
});

test('service worker versions static cache and excludes cross-origin APIs', async ({ page }) => {
  const response = await page.request.get('/sw.js');
  expect(response.ok()).toBeTruthy();
  const source = await response.text();
  expect(source).toMatch(/const CACHE_NAME='moz-saloes-shell-v\d+'/);
  expect(source).toContain("'./agora.html','./parcerias.html'");
  expect(source).toContain('cache.put(request,copy.clone())');
  expect(source).toContain("if(isHome)writes.push(cache.put('./index.html',copy.clone()))");
  expect(source).not.toContain("cache=>cache.put('./index.html',copy)");
  expect(source).toContain('if(url.origin!==self.location.origin)return');
  expect(source).toContain("request.mode==='navigate'");
  expect(source).toContain('const isStaticAsset=');
});


test('directory section and service-list styles are applied', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.section-head').first()).toHaveCSS('display', 'flex');
  const serviceListRule = await page.locator('style').evaluateAll(nodes => nodes.map(node => node.textContent).join('\n'));
  expect(serviceListRule).toContain('.service-list{margin:12px 0');
});

test('navigating to another page never overwrites the cached homepage', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.register('/sw.js');
  });
  await page.reload();
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await page.goto('/'); // Cache a homepage navigation after the worker controls this page.
  await page.goto('/ecossistema.html');
  const workerSource = await (await page.request.get('/sw.js')).text();
  const cacheName = workerSource.match(/const CACHE_NAME='([^']+)'/)?.[1];
  expect(cacheName).toMatch(/^moz-saloes-shell-v\d+$/);
  const cachedHomepage = await page.evaluate(async name => {
    const cache = await caches.open(name);
    const response = await cache.match('./index.html');
    return response ? response.text() : '';
  }, cacheName);
  expect(cachedHomepage).toContain('id="q"');
});


test('like-for-like salon comparison supports shareable comparison links', async ({ page }) => {
  await page.goto('/');
  expect(await page.evaluate(() => typeof window.mozCompareContext?.getSalons)).toBe('function');
  expect(await page.evaluate(() => typeof window.mozCompareContext?.getServices)).toBe('function');
  const response = await page.request.get('/comparador.js');
  expect(response.ok()).toBeTruthy();
  const source = await response.text();
  expect(source).toContain('serviceMatrix(salons)');
  expect(source).toContain('moz-compare-lowest');
  expect(source).toContain("searchParams.set('comparar'");
  expect(source).toContain("document.addEventListener('moz-directory-ready',restoreFromUrl)");
  await expect(page.locator('#mozCompareTray')).toBeAttached();
  await expect(page.locator('#mozCompareModal')).toBeAttached();
});

test('comparison module is cached and price freshness is not overstated', async ({ page }) => {
  await page.goto('/');
  const swResponse = await page.request.get('/sw.js');
  expect(swResponse.ok()).toBeTruthy();
  const sw = await swResponse.text();
  expect(sw).toContain("'./comparador.js'");
  const html = await page.content();
  expect(html).toContain('src="./comparador.js"');
  expect(html).toContain('data da última actualização de cada preço');
  const comparison = await page.request.get('/comparador.js');
  expect(await comparison.text()).toContain('data de confirmação de cada preço');
});


test('booking from comparison delegates to the existing directory booking flow', async ({ page }) => {
  await page.goto('/');
  await page.locator('#enterMozSite').click();
  await expect(page.locator('#mozIntro')).toBeHidden();
  await page.waitForFunction(() =>
    Boolean(window.mozCompareContext && document.querySelector('#mozCompareModal #mozCompareCards'))
  );

  // Install the directory sentinel and activate the comparison action in one
  // browser task so an asynchronous directory refresh cannot replace the
  // sentinel between setup and the delegated click.
  await page.evaluate(() => {
    const results = document.querySelector('#results');
    const original = document.createElement('button');
    original.type = 'button';
    original.dataset.bookSalon = 'test-salon-id';
    original.addEventListener('click', () => { window.__comparisonBookingDelegated = true; });
    results.append(original);

    const modal = document.querySelector('#mozCompareModal');
    modal.classList.add('is-open');
    const action = document.createElement('button');
    action.type = 'button';
    action.dataset.bookSalon = 'test-salon-id';
    modal.querySelector('#mozCompareCards').append(action);
    action.click();
  });

  await expect.poll(() => page.evaluate(() => window.__comparisonBookingDelegated)).toBe(true);
  await expect(page.locator('#mozCompareModal')).not.toHaveClass(/is-open/);
});


test('offers radar normalizes local Mozambican WhatsApp numbers', async ({ page }) => {
  const response = await page.request.get('/ofertas.html');
  expect(response.ok()).toBeTruthy();
  const source = await response.text();
  expect(source).toContain('mozPhone(s.whatsapp)||mozPhone(s.phone)');
  expect(source).toContain("if(digits.startsWith('258'))digits=digits.slice(3)");
  expect(source).toContain("return /^2588[2-7]\\d{7}$/.test(digits)?digits:''");
});


test('homepage keeps secondary tools collapsed until requested', async ({ page }) => {
  await page.goto('/');
  await page.locator('#enterMozSite').click();
  await expect(page.locator('#mozIntro')).toBeHidden();
  await expect(page.locator('#mozToolsMenu')).not.toHaveAttribute('open', '');
  await expect(page.locator('#service-tools')).not.toHaveAttribute('open', '');
  await expect(page.locator('#mozJourneyDrawer')).not.toHaveAttribute('open', '');
  await expect(page.locator('#mozHelpDrawer')).not.toHaveAttribute('open', '');

  await page.locator('#mozToolsMenu > summary').click();
  await expect(page.locator('#mozToolsMenu .moz-tools-panel')).toBeVisible();
  await expect(page.locator('#mozToolsMenu a[href="./campanhas.html"]')).toBeVisible();
  await expect(page.locator('#mozToolsMenu a[href="./ofertas.html"]')).toBeVisible();

  // The tools panel overlays the page; close it explicitly before opening another drawer.
  await page.keyboard.press('Escape');
  await expect(page.locator('#mozToolsMenu')).not.toHaveAttribute('open', '');
  await page.locator('#service-tools > summary').click();
  await expect(page.locator('#featuredCategoriesSection')).toBeVisible();
  await expect(page.locator('#smartMatchForm')).toBeVisible();
  await expect(page.locator('#priceCompareForm')).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(page.locator('#service-tools')).not.toHaveAttribute('open', '');
});

test('mobile services shortcut opens the grouped services panel', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.locator('#enterMozSite').click();
  await expect(page.locator('#mozIntro')).toBeHidden();
  await page.locator('.mobile-quick-nav a[href="#service-tools"]').click();
  await expect(page.locator('#service-tools')).toHaveAttribute('open', '');
  await expect(page.locator('#featuredCategoriesSection')).toBeVisible();
  await expect(page.locator('#smartMatchForm')).toBeVisible();
});

test('help navigation opens the collapsed help and assistant panel', async ({ page }) => {
  await page.goto('/');
  await page.locator('#enterMozSite').click();
  await expect(page.locator('#mozIntro')).toBeHidden();
  await page.locator('header .main-nav a[href="#mozHelp"]').click();
  await expect(page.locator('#mozHelpDrawer')).toHaveAttribute('open', '');
  await expect(page.locator('#mozHelpAgent')).toBeVisible();
});


test('floating help launcher opens the collapsed help drawer', async ({ page }) => {
  await page.goto('/');
  await page.locator('#enterMozSite').click();
  await expect(page.locator('#mozIntro')).toBeHidden();
  await page.locator('#mozHelpLauncher').click();
  await expect(page.locator('#mozHelpDrawer')).toHaveAttribute('open', '');
  await expect(page.locator('#mozHelpAgent')).toBeVisible();
});

test('MOZ Escolha guides discovery using real directory filters', async ({ page }) => {
  await page.goto('/');
  await page.locator('#enterMozSite').click();
  await page.locator('#service-tools > summary').click();
  await expect(page.locator('#smartMatchForm')).toBeAttached();
  await expect(page.locator('#smartService')).toBeAttached();
  await expect(page.locator('#smartProvince')).toBeAttached();
  await expect(page.locator('#smartDistrict')).toBeAttached();
  await expect(page.locator('#smartMode')).toBeAttached();
  await expect(page.locator('#smartBudget')).toBeAttached();
  await expect(page.locator('#smartChoiceReset')).toBeAttached();
  const response = await page.request.get('/app.js');
  expect(response.ok()).toBeTruthy();
  const source = await response.text();
  expect(source).toContain('uniquePublishedServices(state.services)');
  expect(source).toContain("$('serviceMode').value=$('smartMode').value");
  expect(source).toContain("$('district').value=$('smartDistrict').value");
  expect(source).toContain("x.price_mzn!==null");
  await page.locator('#smartBudget').fill('500');
  await page.locator('#smartMode').selectOption('home');
  await page.locator('#smartMatchForm').evaluate(form => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
  await expect(page.locator('#serviceMode')).toHaveValue('home');
  await expect(page.locator('#sortPrice')).toHaveValue('price-asc');
  await page.locator('#smartChoiceReset').click();
  await expect(page.locator('#smartBudget')).toHaveValue('');
  await expect(page.locator('#serviceMode')).toHaveValue('');
  await expect(page.locator('#sortPrice')).toHaveValue('name');
});
