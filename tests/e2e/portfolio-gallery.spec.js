const { test, expect } = require('@playwright/test');

test('owner portfolio accepts multiple images and previews selected work', async ({ page }) => {
  await page.goto('/');
  const upload = page.locator('#ownerPortfolioFile');
  await expect(upload).toHaveAttribute('multiple', '');
  await expect(upload).toHaveAttribute('accept', 'image/jpeg,image/png,image/webp');
  await expect(page.locator('#ownerPortfolioPreview')).toBeAttached();
  await expect(page.locator('#ownerPortfolioStatus')).toBeAttached();
  await expect(page.locator('#ownerPortfolioForm')).toContainText('até 8 fotografias de cada vez');
  await expect(page.locator('#ownerPortfolioForm')).toContainText('optimizadas antes do envio');
});

test('owner portfolio provides a cover-photo management area', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#ownerSettingsPhotoList')).toBeAttached();
  await expect(page.locator('#ownerPortfolioForm')).toContainText('Legenda para este conjunto');
});

test('public portfolio gallery is horizontally scrollable and keyboard accessible', async ({ page }) => {
  await page.goto('/');
  const galleryStyle = await page.locator('body').evaluate(() => {
    const gallery = document.createElement('div');
    gallery.className = 'salon-card-gallery';
    document.body.appendChild(gallery);
    const style = getComputedStyle(gallery);
    const result = { display: style.display, overflowX: style.overflowX, snap: style.scrollSnapType };
    gallery.remove();
    return result;
  });
  expect(galleryStyle.display).toBe('flex');
  expect(galleryStyle.overflowX).toBe('auto');
  expect(galleryStyle.snap).toContain('x');
  await expect(page.locator('#salonImageViewer')).toBeAttached();

  const image = page.locator('body').evaluate(() => {
    const gallery = document.createElement('div');
    gallery.className = 'salon-card-gallery';
    const photo = document.createElement('img');
    photo.alt = 'Trabalho de demonstração';
    photo.tabIndex = 0;
    photo.src = 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=';
    gallery.appendChild(photo);
    document.body.appendChild(gallery);
    return true;
  });
  await image;
  const photo = page.locator('.salon-card-gallery img').last();
  await photo.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#salonImageViewer')).toHaveClass(/is-open/);
  await expect(page.locator('#salonImageViewerCaption')).toContainText('Trabalho de demonstração');
});


test('expanded portfolio viewer navigates photos and shows position', async ({ page }) => {
  await page.goto('/');
  // Keep the end-to-end interaction deterministic: the branded intro is tested elsewhere.
  await page.evaluate(() => {
    document.querySelectorAll('#mozCover, #mozIntro').forEach((overlay) => overlay.remove());
  });
  await page.evaluate(() => {
    const card = document.createElement('article');
    card.className = 'card salon-card';
    const cover = document.createElement('div');
    cover.className = 'salon-visual';
    const first = document.createElement('img');
    first.alt = 'Capa do portefólio';
    first.src = 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=';
    cover.appendChild(first);
    const gallery = document.createElement('div');
    gallery.className = 'salon-card-gallery';
    for (const label of ['Tranças longas', 'Unhas decoradas']) {
      const image = document.createElement('img');
      image.alt = label;
      image.src = 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=';
      gallery.appendChild(image);
    }
    card.append(cover, gallery);
    document.body.appendChild(card);
  });

  await page.locator('.salon-card-gallery img').first().click();
  await expect(page.locator('#salonImageViewer')).toHaveClass(/is-open/);
  await expect(page.locator('#salonImageViewerCount')).toHaveText('2 de 3 fotografias');
  await expect(page.locator('#salonImageViewerCaption')).toHaveText('Tranças longas');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#salonImageViewerCount')).toHaveText('3 de 3 fotografias');
  await expect(page.locator('#salonImageViewerCaption')).toHaveText('Unhas decoradas');
  await page.keyboard.press('Escape');
  await expect(page.locator('#salonImageViewer')).not.toHaveClass(/is-open/);
});


test('portfolio photographs preserve the full image without cropping', async ({ page }) => {
  await page.goto('/');
  const styles = await page.evaluate(() => {
    const main = document.createElement('div');
    main.className = 'salon-visual';
    const mainImage = document.createElement('img');
    main.appendChild(mainImage);

    const gallery = document.createElement('div');
    gallery.className = 'salon-card-gallery';
    const galleryImage = document.createElement('img');
    gallery.appendChild(galleryImage);

    const preview = document.createElement('div');
    preview.className = 'owner-portfolio-preview';
    const previewImage = document.createElement('img');
    preview.appendChild(previewImage);

    document.body.append(main, gallery, preview);
    const result = [
      getComputedStyle(mainImage).objectFit,
      getComputedStyle(galleryImage).objectFit,
      getComputedStyle(previewImage).objectFit
    ];
    main.remove();
    gallery.remove();
    preview.remove();
    return result;
  });

  expect(styles).toEqual(['contain', 'contain', 'contain']);
});


test('unavailable portfolio images show an accessible fallback instead of a broken image', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    const gallery = document.createElement('div');
    gallery.className = 'salon-card-gallery';
    const image = document.createElement('img');
    image.alt = 'Tranças de demonstração';
    gallery.appendChild(image);
    document.body.appendChild(gallery);
    image.dispatchEvent(new Event('error'));
  });

  await expect(page.locator('.salon-card-gallery .salon-image-fallback'))
    .toHaveAttribute('aria-label', 'Tranças de demonstração — indisponível');
  await expect(page.locator('.salon-card-gallery .salon-image-fallback'))
    .toContainText('Fotografia temporariamente indisponível');
  await expect(page.locator('.salon-card-gallery img')).toHaveCount(0);
});
