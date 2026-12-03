const { test, expect } = require('@playwright/test');

test('ecosystem hub presents distinct commercial and strategic collaboration paths', async ({ page }) => {
  await page.goto('/ecossistema.html');
  await expect(page).toHaveTitle(/Ecossistema MOZ SALÕES/i);
  await expect(page.locator('h1')).toContainText('Uma plataforma');
  await expect(page.locator('body')).toContainText('Activação de marca e experiências');
  await expect(page.locator('body')).toContainText('Desenvolvimento e integração');
  await expect(page.locator('body')).toContainText('Investimento, integração ou aquisição');
  await expect(page.locator('body')).toContainText('Não se vendem listas de clientes');
  await expect(page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('link', { name: 'Desenvolvedores' })).toBeVisible();
  await expect(page.locator('a[href^="mailto:"]')).toHaveAttribute('href', /mozdigitalmarket@gmail.com/);
});

test('developer portal accurately discloses current API limitations', async ({ page }) => {
  await page.goto('/desenvolvedores.html');
  await expect(page).toHaveTitle(/Desenvolvedores e Integrações/i);
  await expect(page.locator('body')).toContainText('Não existe API pública geral');
  await expect(page.locator('body')).toContainText('não disponibiliza uma API pública de produção');
  await expect(page.locator('body')).toContainText('Não uses endpoints internos nem copies chaves do frontend');
  await expect(page.locator('a[href="https://github.com/MOZ-SALOES/MOZ-SALOES"]')).toBeVisible();
});

test('homepage links to ecosystem and developer portals', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('nav a[href="./ecossistema.html"]')).toBeVisible();
  await expect(page.locator('a[href="./ecossistema.html"]', { hasText: 'Explorar o ecossistema e oportunidades' })).toBeVisible();
  await expect(page.locator('a[href="./desenvolvedores.html"]')).toBeVisible();
});

test('ecosystem pages are included in the PWA shell cache', async ({ page }) => {
  await page.goto('/');
  const response = await page.request.get('/sw.js');
  expect(response.ok()).toBeTruthy();
  const worker = await response.text();
  expect(worker).toContain('moz-saloes-shell-v12');
  expect(worker).toContain('./ecossistema.html');
  expect(worker).toContain('./desenvolvedores.html');
});
