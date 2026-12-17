const { test, expect } = require('@playwright/test');

test('homepage and fixed overlays stay inside narrow mobile viewports', async ({ page }) => {
  for (const width of [320, 360, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    await page.locator('#enterMozSite').click();
    await expect(page.locator('#mozIntro')).toBeHidden();

    const pageWidth = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
      body: document.body.scrollWidth
    }));
    expect(pageWidth.document, 'Overflow horizontal no documento a ' + width + 'px').toBeLessThanOrEqual(pageWidth.viewport);
    expect(pageWidth.body, 'Overflow horizontal no body a ' + width + 'px').toBeLessThanOrEqual(pageWidth.viewport);

    await page.locator('#mozSettingsSummary').click();
    const panel = await page.locator('.moz-language-panel').boundingBox();
    expect(panel, 'Painel de idioma invisível a ' + width + 'px').not.toBeNull();
    expect(panel.x, 'Painel de idioma ultrapassa a margem esquerda a ' + width + 'px').toBeGreaterThanOrEqual(0);
    expect(panel.x + panel.width, 'Painel de idioma ultrapassa a margem direita a ' + width + 'px').toBeLessThanOrEqual(width + 1);
    expect(panel.width, 'Painel de idioma excede 260px a ' + width + 'px').toBeLessThanOrEqual(260);

    const launcher = await page.locator('#mozHelpLauncher').boundingBox();
    expect(launcher, 'Atalho de ajuda invisível a ' + width + 'px').not.toBeNull();
    expect(launcher.x, 'Atalho de ajuda ultrapassa a margem esquerda a ' + width + 'px').toBeGreaterThanOrEqual(0);
    expect(launcher.x + launcher.width, 'Atalho de ajuda ultrapassa a margem direita a ' + width + 'px').toBeLessThanOrEqual(width + 1);
    const launcherPosition = await page.locator('#mozHelpLauncher').evaluate(el => ({ left: getComputedStyle(el).left, right: getComputedStyle(el).right }));
    expect(launcherPosition.left, 'Atalho de ajuda deve usar ancoragem estável à esquerda').toBe('12px');
    const computedRight = Number.parseFloat(launcherPosition.right);
    expect(Number.isFinite(computedRight), 'A posição direita calculada do atalho deve ser numérica').toBe(true);
    expect(computedRight, 'A folga direita calculada do atalho não pode ser negativa').toBeGreaterThanOrEqual(0);
    expect(computedRight).toBeCloseTo(width - launcher.x - launcher.width, 0);
  }
});
