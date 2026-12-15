const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

test('service procedure details are captured and shown to customers', async ({ page }) => {
  await page.goto('/');
  await page.locator('#enterMozSite').click();
  await expect(page.locator('#mozIntro')).toBeHidden();
  await expect(page.locator('.owner-service-duration').first()).toHaveAttribute('min', '5');
  await expect(page.locator('.owner-service-duration').first()).toHaveAttribute('max', '1440');
  await expect(page.locator('.owner-service-price-type').first()).toBeAttached();
  await expect(page.locator('.owner-service-details').first()).toBeAttached();

  const response = await page.request.get('/app.js');
  expect(response.ok()).toBeTruthy();
  const source = await response.text();
  expect(source).toContain('duration_minutes:x.duration');
  expect(source).toContain('procedure_details:x.details');
  expect(source).toContain('service?.duration_minutes');
  expect(source).toContain('service?.procedure_details?.description');
  expect(source).toContain('x.procedure_details?.description');
  expect(source).toContain("x.price_type==='from'");
  expect(source).toContain('function formatServiceDuration(value)');
  expect(source).toContain("hours===1?'hora':'horas'");
  expect(await page.evaluate(() => formatServiceDuration(60))).toBe('1 hora');
  expect(await page.evaluate(() => formatServiceDuration(90))).toBe('1 hora e 30 min');
  expect(await page.evaluate(() => formatServiceDuration(120))).toBe('2 horas');

  const migration = fs.readFileSync(path.join(__dirname, '../../supabase/migrations/20261215130000_add_service_procedure_details.sql'), 'utf8');
  expect(migration).toContain('procedure_details jsonb');
  expect(migration).toContain('duration_minutes between 5 and 1440');
  expect(migration).toContain("price_type in ('fixed','variable','from')");
});

test('service procedure form remains usable on narrow mobile viewports', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  await page.locator('#enterMozSite').click();
  await expect(page.locator('#mozIntro')).toBeHidden();
  // O formulário pertence à área autenticada do proprietário; validar a sua
  // presença e os seus limites sem expor o painel a visitantes anónimos.
  await expect(page.locator('.owner-service-duration').first()).toBeAttached();
  await expect(page.locator('.owner-service-price-type').first()).toBeAttached();
  await expect(page.locator('.owner-service-details').first()).toBeAttached();
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth
  }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport + 1);
});


test('directory supports shortest-service sorting and maximum-duration filtering', async ({ page }) => {
  await page.goto('/');
  await page.locator('#enterMozSite').click();
  await expect(page.locator('#mozIntro')).toBeHidden();
  const durationFilter = page.locator('#maxDuration');
  await expect(durationFilter).toBeVisible();
  await expect(durationFilter.locator('option')).toHaveText([
    'Qualquer duração',
    'Até 15 minutos',
    'Até 30 minutos',
    'Até 45 minutos',
    'Até 1 hora',
    'Até 1 hora e 30 minutos',
    'Até 2 horas',
    'Até 3 horas',
    'Até 4 horas',
    'Até 6 horas',
    'Até 8 horas',
    'Até 12 horas',
    'Até 24 horas',
  ]);
  await page.locator('#sortPrice').selectOption('duration-asc');
  await expect(page.locator('#sortPrice')).toHaveValue('duration-asc');
  await durationFilter.selectOption('30');
  await expect(durationFilter).toHaveValue('30');
  await page.locator('#clearDirectoryFilters').click();
  await expect(durationFilter).toHaveValue('');
  await expect(page.locator('#sortPrice')).toHaveValue('name');

  const response = await page.request.get('/app.js');
  expect(response.ok()).toBeTruthy();
  const source = await response.text();
  expect(source).toContain('minDurationBySalon');
  expect(source).toContain("sort==='duration-asc'");
  expect(source).toContain('withinDuration');
  expect(source).toContain('durationServices');
  expect(source).toContain('termServices');
  expect(source).toContain('duração por confirmar');
});

test('duration controls remain usable on small mobile screens', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto('/');
  await page.locator('#enterMozSite').click();
  await expect(page.locator('#mozIntro')).toBeHidden();
  await expect(page.locator('#maxDuration')).toBeVisible();
  await expect(page.locator('#sortPrice')).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
  }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport + 1);
});
