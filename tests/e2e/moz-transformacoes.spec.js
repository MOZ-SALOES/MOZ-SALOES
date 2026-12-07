const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  // Keep the image element stable: the gallery replaces failed remote images with a fallback.
  await page.route('https://images.example/**', route => route.fulfill({
    status: 200,
    contentType: 'image/svg+xml',
    body: '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240" viewBox="0 0 320 240"><rect width="320" height="240" fill="#dce7f5"/></svg>'
  }));
});

const mockSupabase = `
window.supabase = {
  createClient: () => ({
    from(table) {
      const builder = {
        select() { return this; }, eq() { return this; }, order() { return this; }, limit() { return this; },
        then(resolve, reject) {
          const rows = {
            salons: [
              { id: 'salon-1', name: 'Studio Matola', province: 'Maputo Província', district: 'Matola', neighborhood: 'Matola', status: 'active' },
              { id: 'salon-2', name: 'Beleza Nampula', province: 'Nampula', district: 'Nampula', neighborhood: 'Centro', status: 'active' }
            ],
            salon_images: [
              { id: 'photo-1', salon_id: 'salon-1', image_path: 'owner/salon-1/photo-1.jpg', caption: 'Tranças africanas', created_at: '2026-12-07T09:00:00Z', sort_order: 1 },
              { id: 'photo-2', salon_id: 'salon-2', image_path: 'owner/salon-2/photo-2.jpg', caption: 'Manicure elegante', created_at: '2026-12-06T09:00:00Z', sort_order: 1 },
              { id: 'photo-3', salon_id: 'inactive', image_path: 'inactive/photo.jpg', caption: 'Não deve aparecer', created_at: '2026-12-05T09:00:00Z', sort_order: 1 }
            ]
          };
          return Promise.resolve({ data: rows[table] || [], error: null }).then(resolve, reject);
        }
      };
      return builder;
    },
    storage: { from: () => ({ getPublicUrl: path => ({ data: { publicUrl: 'https://images.example/' + path } }) }) }
  })
};
`;

test('MOZ Transformação presents published work from active profiles', async ({ page }) => {
  await page.route('**/supabase-js*', route => route.fulfill({ contentType: 'application/javascript', body: mockSupabase }));
  await page.goto('/transformacoes.html');
  await expect(page).toHaveTitle(/MOZ Transformação/i);
  await expect(page.locator('.card')).toHaveCount(2);
  await expect(page.locator('.card').first()).toContainText('Studio Matola');
  await expect(page.locator('.card').first()).toContainText('Tranças africanas');
  await expect(page.locator('.card').first().locator('img')).toHaveAttribute('src', 'https://images.example/owner/salon-1/photo-1.jpg');
  await expect(page.locator('.card').first().locator('a')).toHaveAttribute('href', /studio-matola-salon-1/);
});

test('MOZ Transformação filters by text and province and excludes inactive profiles', async ({ page }) => {
  await page.route('**/supabase-js*', route => route.fulfill({ contentType: 'application/javascript', body: mockSupabase }));
  await page.goto('/transformacoes.html');
  await page.locator('#search').fill('tranças');
  await expect(page.locator('.card')).toHaveCount(1);
  await page.locator('#search').fill('');
  await page.locator('#province').selectOption('Nampula');
  await expect(page.locator('.card')).toHaveCount(1);
  await expect(page.locator('.card').first()).toContainText('Beleza Nampula');
  await expect(page.locator('.card')).not.toContainText('Não deve aparecer');
});

test('MOZ Transformação opens an accessible image viewer and supports keyboard navigation', async ({ page }) => {
  await page.route('**/supabase-js*', route => route.fulfill({ contentType: 'application/javascript', body: mockSupabase }));
  await page.goto('/transformacoes.html');
  const firstImage = page.locator('.card .visual img').first();
  await firstImage.click();
  await expect(page.locator('#viewer')).toBeVisible();
  await expect(page.locator('#viewer')).toHaveAttribute('aria-modal', 'true');
  await expect(page.locator('#viewer-count')).toHaveText('1 / 2');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#viewer-count')).toHaveText('2 / 2');
  await page.keyboard.press('Escape');
  await expect(page.locator('#viewer')).toBeHidden();
  await expect(firstImage).toBeFocused();
});

test('MOZ Transformação viewer supports touch swipe between photographs', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Swipe is validated in the mobile viewport.');
  await page.route('**/supabase-js*', route => route.fulfill({ contentType: 'application/javascript', body: mockSupabase }));
  await page.goto('/transformacoes.html');
  await page.locator('.card .visual img').first().click();
  await page.locator('#viewer').evaluate(element => {
    const touch = (type, screenX) => {
      const event = new Event(type, { bubbles: true });
      Object.defineProperty(event, 'changedTouches', { value: [{ screenX }] });
      return event;
    };
    const start = touch('touchstart', 230);
    const end = touch('touchend', 90);
    element.dispatchEvent(start);
    element.dispatchEvent(end);
  });
  await expect(page.locator('#viewer-count')).toHaveText('2 / 2');
});

test('MOZ Transformação filters by province, district and neighbourhood', async ({ page }) => {
  await page.route('**/supabase-js*', route => route.fulfill({ contentType: 'application/javascript', body: mockSupabase }));
  await page.goto('/transformacoes.html');
  await page.locator('#province').selectOption('Maputo Província');
  await page.locator('#district').selectOption('Matola');
  await page.locator('#neighborhood').selectOption('Matola');
  await expect(page.locator('.card')).toHaveCount(1);
  await expect(page.locator('.card').first()).toContainText('Studio Matola');
});
