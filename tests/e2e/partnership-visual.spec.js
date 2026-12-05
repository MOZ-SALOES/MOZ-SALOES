const { test, expect } = require('@playwright/test');

test.describe('Partnership section visual polish', () => {
  test('keeps partnership cards professional without removing category icons', async ({ page }) => {
    await page.goto('/');

    const cards = page.locator('#mozPartners .moz-partner-card');
    await expect(cards).toHaveCount(6);
    await expect(page.locator('#mozPartners .moz-partner-card > span')).toHaveCount(0);
    await expect(cards.locator('h3')).toHaveText([
      'Parcerias institucionais',
      'Patrocínio comercial',
      'Parceiros tecnológicos',
      'Investimento e expansão',
      'Publicidade responsável',
      'Licenciamento ou aquisição',
    ]);

    const appResponse = await page.request.get('/app.js');
    expect(appResponse.ok()).toBeTruthy();
    const appSource = await appResponse.text();
    expect(appSource).toContain("{slug:'corte',icon:'✂️',label:'Corte'}");
    await expect(page.locator('#featuredCategoriesSection')).toHaveCount(1);
  });
});
