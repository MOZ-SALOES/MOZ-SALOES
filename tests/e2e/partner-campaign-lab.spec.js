const { test, expect } = require('@playwright/test');

test('partner campaign lab previews sponsored content and builds a proposal', async ({ page }) => {
  await page.goto('/parcerias.html');
  await expect(page).toHaveTitle(/Laboratório de Parcerias/i);
  await expect(page.locator('#adPreview')).toContainText('Patrocinado');
  await page.locator('#company').fill('Empresa Exemplo');
  await page.locator('#contact').fill('Contacto Exemplo');
  await page.locator('#campaign').fill('Campanha de demonstração');
  await page.locator('#headline').fill('Conhece a nossa iniciativa');
  await page.locator('#message').fill('Uma campanha de demonstração com mensagem transparente.');
  await page.locator('input[name="province"][value="Maputo Cidade"]').check();
  await page.locator('#generateBtn').click();
  await expect(page.locator('#briefOutput')).toContainText('Empresa Exemplo');
  await expect(page.locator('#briefOutput')).toContainText('Maputo Cidade');
  await expect(page.locator('#copyBtn')).toBeEnabled();
  await expect(page.locator('#emailBtn')).toHaveAttribute('href', /mailto:mozdigitalmarket@gmail.com/);
});

test('partner campaign lab rejects an end date before the start date', async ({ page }) => {
  await page.goto('/parcerias.html');
  await page.locator('#company').fill('Empresa Exemplo');
  await page.locator('#contact').fill('Contacto Exemplo');
  await page.locator('#campaign').fill('Campanha de demonstração');
  await page.locator('#headline').fill('Título');
  await page.locator('#message').fill('Mensagem de demonstração.');
  await page.locator('#startDate').fill('2027-05-20');
  await page.locator('#endDate').fill('2027-05-10');
  await page.locator('#generateBtn').click();
  await expect(page.locator('#formMessage')).toContainText('data de fim');
  await expect(page.locator('#copyBtn')).toBeDisabled();
});

test('partner lab clearly discloses its demo-only limitations', async ({ page }) => {
  await page.goto('/parcerias.html');
  await expect(page.locator('body')).toContainText('Não publica anúncios');
  await expect(page.locator('body')).toContainText('não estima alcance');
  await expect(page.locator('a[href*="github.com"]')).toHaveCount(0);
  await expect(page.locator('body')).toContainText('Qualquer activação depende de análise, disponibilidade e acordo formal.');
});

test('partner campaign lab resets the preview and generated brief', async ({ page }) => {
  await page.goto('/parcerias.html');
  await page.locator('#company').fill('Empresa Temporária');
  await page.locator('#headline').fill('Mensagem temporária');
  await expect(page.locator('#previewCompany')).toHaveText('Empresa Temporária');
  await page.locator('#resetBtn').click();
  await expect(page.locator('#company')).toHaveValue('');
  await expect(page.locator('#previewCompany')).toHaveText('Empresa / organização');
  await expect(page.locator('#copyBtn')).toBeDisabled();
});
