const { test, expect } = require('@playwright/test');

test.describe('Partnership section visual polish', () => {
  test('keeps partnership cards professional without removing category icons', async ({ page }) => {
    await page.goto('/');

    const cards = page.locator('#mozPartners .moz-partner-card');
    await expect(cards).toHaveCount(6);
    await expect(page.locator('#mozPartners .moz-partner-card > span')).toHaveCount(0);

    for (const heading of [
      'Parcerias institucionais',
      'Patrocínio comercial',
      'Parceiros tecnológicos',
      'Investimento e expansão',
      'Publicidade responsável',
      'Licenciamento ou aquisição',
    ]) {
      await expect(cards.filter({ has: page.locator('h3', { hasText: heading }) })).toHaveCount(1);
    }

    const appScripts = await page.locator('script').allTextContents();
    expect(appScripts.join('\n')).toContain("{slug:'corte',icon:'✂️',label:'Corte'}");
    await expect(page.locator('#featuredCategoriesSection')).toBeVisible();
  });
});
