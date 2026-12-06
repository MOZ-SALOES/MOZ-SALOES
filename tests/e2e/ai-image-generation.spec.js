import { test, expect } from '@playwright/test';

test('MOZ DIVULGA keeps AI photo controls hidden without a configured owner session', async ({ page }) => {
  await page.goto('/moz-divulga.html');
  await expect(page.locator('#aiPhotoPanel')).toBeHidden();
  await expect(page.locator('#photo')).toBeVisible();
});

test('AI generation stays server-side and the browser does not contain provider secrets', async ({ page }) => {
  const response = await page.request.get('/moz-divulga.html');
  expect(response.ok()).toBeTruthy();
  const html = await response.text();
  expect(html).toContain("generate-divulga-image");
  expect(html).toContain('MOZ_AI_IMAGE_ENABLED=false');
  expect(html).not.toContain("OPENAI_API_KEY");
  expect(html).not.toContain("gpt-image-2.6-flare");
});

test('AI generation quota migration keeps counters private and limits both user and global usage', async ({ page }) => {
  const response = await page.request.get('/supabase/migrations/20261206110139_create_ai_image_generation_limits.sql');
  expect(response.ok()).toBeTruthy();
  const sql = await response.text();
  expect(sql).toContain('enable row level security');
  expect(sql).toContain('revoke all on public.ai_image_generation_usage from public, anon, authenticated');
  expect(sql).toContain('p_user_limit');
  expect(sql).toContain('p_global_limit');
});
