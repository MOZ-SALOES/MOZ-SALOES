const { test, expect } = require('@playwright/test');

test('owner service form captures duration, price mode and procedure details', async ({ page }) => {
  await page.goto('/');
  const html = await page.content();
  expect(html).toContain('class="owner-service-duration"');
  expect(html).toContain('class="owner-service-price-type"');
  expect(html).toContain('class="owner-service-details"');
  const response = await page.request.get('/app.js');
  const source = await response.text();
  expect(source).toContain('duration_minutes:x.duration===\'\'?null:Number(x.duration)');
  expect(source).toContain('procedure_details:x.details?{description:x.details}: {}');
  expect(source).toContain('services_duration_minutes_valid');
  expect(source).toContain('service.duration_minutes');
});
