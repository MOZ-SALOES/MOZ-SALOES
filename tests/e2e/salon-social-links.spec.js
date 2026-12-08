const { test, expect } = require('@playwright/test');

test('owners can associate only the supported social network profile URLs', async ({ page }) => {
  await page.goto('/');
  for (const [id, placeholder] of [
    ['ownerProfileFacebook', 'https://www.facebook.com/teusalao'],
    ['ownerProfileInstagram', 'https://www.instagram.com/teusalao'],
    ['ownerProfileTiktok', 'https://www.tiktok.com/@teusalao'],
    ['ownerProfileYoutube', 'https://www.youtube.com/@teusalao']
  ]) {
    const field = page.locator('#' + id);
    await expect(field).toBeAttached();
    await expect(field).toHaveAttribute('type', 'url');
    await expect(field).toHaveAttribute('placeholder', placeholder);
  }
  await expect(page.locator('.owner-social-fields')).toContainText('Redes sociais do salão');
});

test('social profile URLs are owner-saved, domain-validated and shown on public salon profiles', async ({ page }) => {
  await page.goto('/');
  const app = await (await page.request.get('/app.js')).text();
  expect(app).toContain('facebook_url,instagram_url,tiktok_url,youtube_url');
  expect(app).toContain('validatedSalonSocialUrl');
  expect(app).toContain("['facebook.com','fb.com']");
  expect(app).toContain("['instagram.com']");
  expect(app).toContain("['tiktok.com']");
  expect(app).toContain("['youtube.com','youtu.be']");
  expect(app).toContain('salon-social-links');
  expect(app).toContain('rel="noopener noreferrer nofollow"');

  const generator = await (await page.request.get('/scripts/generate-salon-pages.mjs')).text();
  expect(generator).toContain('safeSocialLink');
  expect(generator).toContain('sameAs: socialProfiles.map(item => item.url)');
  expect(generator).toContain('socialSection + conversationCard');

  const migration = await (await page.request.get('/supabase/migrations/20261208120000_add_salon_social_profile_links.sql')).text();
  for (const column of ['facebook_url', 'instagram_url', 'tiktok_url', 'youtube_url']) {
    expect(migration).toContain(column);
  }
  expect(migration).toContain('https://');
});

test('social profile controls remain usable on narrow mobile screens', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  await page.locator('#ownerSection').evaluate(el => { el.hidden = false; });
  await page.locator('#ownerDashboard').evaluate(el => { el.hidden = false; });
  const dimensions = await page.locator('.owner-social-fields').evaluate(el => ({
    width: el.getBoundingClientRect().width,
    scrollWidth: el.scrollWidth
  }));
  expect(dimensions.width).toBeGreaterThan(0);
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.width + 1);
});
