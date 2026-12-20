const { test, expect } = require('./fixtures');

const salonId = '00000000-0000-4000-8000-000000000201';

async function enterPublicSite(page) {
  const enter = page.locator('#enterMozSite');
  if (await enter.isVisible().catch(() => false)) {
    await enter.click();
    await expect(page.locator('#mozIntro')).toBeHidden();
  }
}

test('public salon cards show approved ratings and guide visitors to sign in before reviewing', async ({ page }) => {
  await page.goto('/');
  await enterPublicSite(page);
  const widget = page.locator('.salon-card[data-salon-id="' + salonId + '"] .salon-review-widget');
  await expect(widget).toBeVisible();
  await expect(widget).toContainText('Ainda sem avaliações publicadas');
  await widget.getByRole('button', { name: 'Avaliar este salão' }).click();
  await expect(page.locator('#salonReviewDialog')).toBeVisible();
  await expect(page.locator('#salonReviewLogin')).toBeVisible();
  await page.getByRole('button', { name: 'Entrar / Criar conta' }).click();
  await expect(page.locator('#ownerSection')).toBeVisible();
  await expect(page.locator('#ownerLoginForm')).toBeVisible();
});

test('authenticated customers can submit one pending salon review with validated rating and comment', async ({ page }) => {
  await page.goto('/');
  await enterPublicSite(page);
  await page.evaluate(() => {
    const client = window.supabaseClient;
    client.auth.getSession = async () => ({
      data: { session: { user: { id: '00000000-0000-4000-8000-000000000901' } } },
      error: null
    });
    client.from = table => ({
      insert: async payload => {
        window.__reviewInsert = { table, payload };
        return { error: null };
      }
    });
  });
  const widget = page.locator('.salon-card[data-salon-id="' + salonId + '"] .salon-review-widget');
  await widget.getByRole('button', { name: 'Avaliar este salão' }).click();
  await expect(page.locator('#salonReviewForm')).toBeVisible();
  await page.locator('#salonReviewRating').selectOption('5');
  await page.locator('#salonReviewComment').fill('Atendimento cuidadoso e resultado excelente.');
  await page.getByRole('button', { name: 'Enviar avaliação' }).click();
  await expect(page.locator('#salonReviewStatus')).toContainText('enviada para moderação');
  const submitted = await page.evaluate(() => window.__reviewInsert);
  expect(submitted.table).toBe('reviews');
  expect(submitted.payload).toMatchObject({
    salon_id: salonId,
    customer_id: '00000000-0000-4000-8000-000000000901',
    rating: 5,
    comment: 'Atendimento cuidadoso e resultado excelente.'
  });
  expect(submitted.payload).not.toHaveProperty('status');
});

test('public review comments are rendered as text, never interpreted as HTML', async ({ page }) => {
  await page.route('**/rest/v1/reviews*', async route => {
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET,OPTIONS', 'access-control-allow-headers': 'apikey,authorization,content-type,prefer,range' }, body: '' });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*', 'content-range': '0-0/1', 'cache-control': 'no-store' },
      body: JSON.stringify([{
        id: 'review-safe-1',
        salon_id: salonId,
        rating: 5,
        comment: '<img src=x onerror=alert(1)> Serviço excelente.',
        created_at: '2026-12-20T08:00:00Z'
      }])
    });
  });
  await page.goto('/');
  await enterPublicSite(page);
  const comment = page.locator('.salon-review-comment');
  await expect(comment).toContainText('<img src=x onerror=alert(1)> Serviço excelente.');
  await expect(comment.locator('img')).toHaveCount(0);
  await expect(page.locator('.salon-review-score')).toContainText('5,0/5');
});

test('review privacy migration grants anonymous access only to non-identifying review fields', async ({ page }) => {
  await page.goto('/');
  const response = await page.request.get('/supabase/migrations/20261220081854_secure_public_review_reads.sql');
  expect(response.ok()).toBeTruthy();
  const sql = await response.text();
  expect(sql).toContain('revoke select on table public.reviews from anon');
  expect(sql).toContain('id, salon_id, rating, comment, status, created_at');
  expect(sql).not.toMatch(/grant\s+select\s*\([^)]*customer_id/is);
});
