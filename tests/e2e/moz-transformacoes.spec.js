const { test, expect } = require('@playwright/test');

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
  await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', route => route.fulfill({ contentType: 'application/javascript', body: mockSupabase }));
  await page.goto('/transformacoes.html');
  await expect(page).toHaveTitle(/MOZ Transformação/i);
  await expect(page.locator('.card')).toHaveCount(2);
  await expect(page.locator('.card').first()).toContainText('Studio Matola');
  await expect(page.locator('.card').first()).toContainText('Tranças africanas');
  await expect(page.locator('.card').first().locator('img')).toHaveAttribute('src', 'https://images.example/owner/salon-1/photo-1.jpg');
  await expect(page.locator('.card').first().locator('a')).toHaveAttribute('href', /studio-matola-salon-1/);
});

test('MOZ Transformação filters by text and province and excludes inactive profiles', async ({ page }) => {
  await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', route => route.fulfill({ contentType: 'application/javascript', body: mockSupabase }));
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
  await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', route => route.fulfill({ contentType: 'application/javascript', body: mockSupabase }));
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
  await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', route => route.fulfill({ contentType: 'application/javascript', body: mockSupabase }));
  await page.goto('/transformacoes.html');
  await page.locator('.card .visual img').first().click();
  await page.locator('#viewer').evaluate(element => {
    const touchStart = new Touch({ identifier: 1, target: element, clientX: 230, clientY: 300, screenX: 230, screenY: 300, pageX: 230, pageY: 300, radiusX: 1, radiusY: 1, rotationAngle: 0, force: 1 });
    const touchEnd = new Touch({ identifier: 1, target: element, clientX: 90, clientY: 300, screenX: 90, screenY: 300, pageX: 90, pageY: 300, radiusX: 1, radiusY: 1, rotationAngle: 0, force: 1 });
    element.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, changedTouches: [touchStart], touches: [touchStart] }));
    element.dispatchEvent(new TouchEvent('touchend', { bubbles: true, changedTouches: [touchEnd], touches: [] }));
  });
  await expect(page.locator('#viewer-count')).toHaveText('2 / 2');
});

test('MOZ Transformação filters by province, district and neighbourhood', async ({ page }) => {
  await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', route => route.fulfill({ contentType: 'application/javascript', body: mockSupabase }));
  await page.goto('/transformacoes.html');
  await page.locator('#province').selectOption('Maputo Província');
  await page.locator('#district').selectOption('Matola');
  await page.locator('#neighborhood').selectOption('Matola');
  await expect(page.locator('.card')).toHaveCount(1);
  await expect(page.locator('.card').first()).toContainText('Studio Matola');
});
