const { test, expect } = require('@playwright/test');

test.describe('Owner profile showcase', () => {
  test('owner panel includes a customer-facing profile preview and editing shortcuts', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#ownerProfileShowcase')).toBeAttached();
    await expect(page.locator('#ownerProfileShowcaseTitle')).toHaveText('Pré-visualização do teu perfil');
    await expect(page.locator('#ownerProfileShowcaseCard')).toContainText('Selecciona um salão publicado');
    await expect(page.locator('#ownerProfilePreviewEdit')).toHaveText('Editar informações');
    await expect(page.locator('#ownerProfilePreviewOpen')).toHaveAttribute('aria-disabled', 'true');
  });

  test('profile growth checklist uses eight practical quality checks', async ({ page }) => {
    await page.goto('/');
    const source = await page.request.get('/app.js');
    expect(source.ok()).toBeTruthy();
    const script = await source.text();
    expect(script).toContain("$('ownerGrowthScore').textContent=score+'/8'");
    expect(script).toContain('Pelo menos 3 serviços publicados');
    expect(script).toContain('Pelo menos 3 fotografias no perfil');
    expect(script).toContain('Horários de atendimento definidos');
  });

  test('profile preview remains readable on a narrow mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/');
    await page.evaluate(() => { document.querySelector('#ownerSection').hidden = false; document.querySelector('#ownerDashboard').hidden = false; });
    const layout = await page.locator('#ownerProfileShowcaseCard').evaluate(el => ({
      width: el.getBoundingClientRect().width,
      scrollWidth: el.scrollWidth,
      columns: getComputedStyle(el).gridTemplateColumns
    }));
    expect(layout.width).toBeLessThanOrEqual(360);
    expect(layout.scrollWidth).toBeLessThanOrEqual(layout.width + 1);
  });
  test('owners can share a campaign through a public deep link', async ({ page }) => {
    await page.goto('/');
    const app = await page.request.get('/app.js');
    expect(app.ok()).toBeTruthy();
    const appSource = await app.text();
    expect(appSource).toContain('data-promo-share');
    expect(appSource).toContain("url.searchParams.set('promocao',p.id)");
    expect(appSource).toContain('navigator.share');

    const offers = await page.request.get('/ofertas.html');
    expect(offers.ok()).toBeTruthy();
    const offersSource = await offers.text();
    expect(offersSource).toContain("get('promocao')");
    expect(offersSource).toContain('sharedOfferCard');
    expect(offersSource).toContain('data-share-offer');
    expect(offersSource).toContain('Partilhar oferta');
  });

});
