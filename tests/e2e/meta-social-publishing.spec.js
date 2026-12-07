import { test, expect } from '@playwright/test';

test('Meta automatic publishing panel stays hidden until server configuration and owner session', async ({ page }) => {
  await page.goto('/moz-divulga.html');
  await expect(page.locator('#metaSocialPanel')).toBeHidden();
});

test('Meta credentials and access tokens are not embedded in the public studio', async ({ page }) => {
  const response = await page.request.get('/moz-divulga.html');
  expect(response.ok()).toBeTruthy();
  const html = await response.text();
  expect(html).toContain('meta-oauth-start');
  expect(html).toContain('meta-social');
  expect(html).toContain('MOZ_META_SOCIAL_ENABLED=false');
  expect(html).not.toContain('META_APP_SECRET');
  expect(html).not.toContain('MOZ_META_TOKEN_ENCRYPTION_KEY');
  expect(html).not.toContain('token_ciphertext');
});

test('Meta migration stores encrypted connections and idempotent per-destination history privately', async ({ page }) => {
  const response = await page.request.get('/supabase/migrations/20261206110751_create_meta_social_publishing.sql');
  expect(response.ok()).toBeTruthy();
  const sql = await response.text();
  expect(sql).toContain('alter table public.meta_social_connections enable row level security');
  expect(sql).toContain('revoke all on public.meta_social_connections from public, anon, authenticated');
  expect(sql).toContain('meta_publications_idempotency_unique');
  expect(sql).toContain("values ('meta-social-media','meta-social-media',false");
});

test('Meta callback is public only for the one-time state-protected OAuth return', async ({ page }) => {
  const response = await page.request.get('/supabase/config.toml');
  expect(response.ok()).toBeTruthy();
  const config = await response.text();
  expect(config).toContain('[functions.meta-oauth-start]\nverify_jwt = true');
  expect(config).toContain('[functions.meta-oauth-callback]\nverify_jwt = false');
  expect(config).toContain('[functions.meta-social]\nverify_jwt = true');
});

test('MOZ DIVULGA exports a high-resolution 4:5 poster suitable for mobile social sharing', async ({ page }) => {
  await page.goto('/moz-divulga.html');
  const dimensions = await page.locator('#poster').evaluate(canvas => ({ width: canvas.width, height: canvas.height }));
  expect(dimensions).toEqual({ width: 2160, height: 2700 });
});

test('MOZ DIVULGA derives the public salon permalink from the selected owner salon', async ({ page }) => {
  await page.goto('/moz-divulga.html');
  const response = await page.request.get('/moz-divulga.html');
  const html = await response.text();
  expect(html).toContain('function salonSeoPath(salon)');
  expect(html).toContain("'saloes/'+slug+'-'+String(salon.id)+'/'");
  expect(html).toContain('applySelectedSalonLink()');
  expect(html).toContain('O link directo foi associado automaticamente ao cartaz');
});

test('MOZ DIVULGA keeps poster creation free and unlimited without paid AI dependencies', async ({ page }) => {
  await page.goto('/moz-divulga.html');
  await expect(page.locator('#build')).toBeVisible();
  await expect(page.locator('#photo')).toBeVisible();
  await expect(page.locator('#download')).toBeVisible();
  const response = await page.request.get('/moz-divulga.html');
  const html = await response.text();
  expect(html).toContain('sem limite de quantidade ou créditos');
  expect(html).not.toContain('generate-divulga-image');
  expect(html).not.toContain('OPENAI_API_KEY');
  const configResponse = await page.request.get('/supabase/config.toml');
  const config = await configResponse.text();
  expect(config).not.toContain('[functions.generate-divulga-image]');
});
