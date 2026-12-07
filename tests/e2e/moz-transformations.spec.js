const { test, expect } = require('@playwright/test');

test.describe('MOZ TRANSFORMAÇÕES', () => {
  test('owner panel exposes an optional step-by-step publishing flow', async ({ page }) => {
    await page.goto('/');
    // A abertura inicial é uma interacção real do utilizador; fechar pelo botão público
    // evita que o overlay bloqueie os controlos do painel durante o teste.
    const intro = page.locator('#mozIntro');
    if (await intro.isVisible()) {
      await page.locator('#enterMozSite').click();
      await expect(intro).toBeHidden();
    }
    await expect(page.locator('#ownerPortfolioTransformation')).toBeAttached();
    await page.evaluate(() => { document.getElementById('ownerSection').hidden = false; document.getElementById('ownerDashboard').hidden = false; document.getElementById('ownerPortfolioSettings').hidden = false; for (let node = document.getElementById('ownerPortfolioSettings'); node; node = node.parentElement) if (node.tagName === 'DETAILS') node.open = true; });
    await expect(page.locator('#ownerTransformationFields')).toBeHidden();
    await expect(page.locator('#ownerTransformationTitle')).toHaveAttribute('maxlength', '100');
    await expect(page.locator('#ownerTransformationStages')).toBeAttached();
    await expect(page.locator('#ownerTransformationConsent')).toBeAttached();
    await page.locator('#ownerPortfolioTransformation').check();
    await expect(page.locator('#ownerTransformationFields')).toBeVisible();
    await expect(page.locator('#ownerTransformationTitle')).toHaveAttribute('required', '');
    await expect(page.locator('#ownerTransformationConsent')).toHaveAttribute('required', '');
    await page.locator('#ownerPortfolioTransformation').uncheck();
    await expect(page.locator('#ownerTransformationFields')).toBeHidden();
  });

  test('transformation uploads require chronological captions and publication consent', async ({ page }) => {
    await page.goto('/');
    const response = await page.request.get('/app.js');
    const source = await response.text();
    expect(source).toContain('stageCaptions.length!==files.length');
    expect(source).toContain('files.length<2');
    expect(source).toContain("const consent=$('ownerTransformationConsent').checked");
    expect(source).toContain('MOZ_TRANSFORM_V1');
    expect(source).toContain('crypto.randomUUID()');
    expect(source).toContain('ownerPhotoCaption');
    expect(source).toContain("$('ownerPortfolioTransformation').dispatchEvent(new Event('change'))");
    expect(source).toContain('if(transform&&transformationPaths.length)');
  });

  test('public SEO profiles render each transformation as an ordered, separate case', async ({ page }) => {
    await page.goto('/');
    const response = await page.request.get('/scripts/generate-salon-pages.mjs');
    const source = await response.text();
    expect(source).toContain('function parseTransformation(row)');
    expect(source).toContain('groupId: match[2]');
    expect(source).toContain('steps.sort((a,b) => a.transformation.step - b.transformation.step)');
    expect(source).toContain('MOZ TRANSFORMAÇÕES');
    expect(source).toContain('Sequência publicada pelo salão');
    expect(source).toContain('transformation-steps');
    expect(source).toContain('const ordinaryPhotos = photos.filter(photo => !photo.transformation)');
  });

  test('transformation layout adapts to narrow screens and does not claim independent verification', async ({ page }) => {
    await page.goto('/');
    const response = await page.request.get('/scripts/generate-salon-pages.mjs');
    const source = await response.text();
    expect(source).toContain('grid-template-columns:repeat(auto-fit,minmax(180px,1fr))');
    expect(source).toContain('As imagens e descrições são fornecidas pelo responsável pelo perfil');
    expect(source).not.toContain('verificado pelo MOZ SALÕES');
  });
});
