const { test, expect } = require('@playwright/test');

test.describe('MOZ METAS — planeador de metas do salão', () => {
  test('calcula meta diária, atendimentos e progresso com valores padrão', async ({ page }) => {
    await page.goto('/metas-salao.html');
    await expect(page.getByRole('heading', { name: 'Transforma objectivos em metas diárias.' })).toBeVisible();
    await expect(page.locator('#dailyTarget')).toContainText('3');
    await expect(page.locator('#remainingTarget')).toContainText('75');
    await expect(page.locator('#monthlyBookings')).toHaveText('200');
    await expect(page.locator('#dailyBookings')).toHaveText('8');
    await expect(page.locator('#progressText')).toContainText('25%');
  });

  test('recalcula quando a facturação actual muda', async ({ page }) => {
    await page.goto('/metas-salao.html');
    await page.locator('#currentRevenue').fill('50000');
    await page.getByRole('button', { name: 'Calcular as minhas metas' }).click();
    await expect(page.locator('#remainingTarget')).toContainText('50');
    await expect(page.locator('#progressText')).toContainText('50%');
  });

  test('rejeita dias decorridos acima dos dias de funcionamento', async ({ page }) => {
    await page.goto('/metas-salao.html');
    await page.locator('#elapsedDays').fill('27');
    await page.getByRole('button', { name: 'Calcular as minhas metas' }).click();
    await expect(page.locator('#advice')).toContainText('não podem exceder');
    await expect(page.locator('#dailyTarget')).toHaveText('—');
  });

  test('guarda e recupera o plano apenas no dispositivo', async ({ page }) => {
    await page.goto('/metas-salao.html');
    await page.locator('#monthlyGoal').fill('120000');
    await page.getByRole('button', { name: 'Guardar neste dispositivo' }).click();
    await expect(page.locator('#saveStatus')).toContainText('guardado neste dispositivo');
    await page.reload();
    await expect(page.locator('#monthlyGoal')).toHaveValue('120000');
  });

  test('partilha o resumo pelo WhatsApp sem enviar automaticamente', async ({ page }) => {
    await page.goto('/metas-salao.html');
    await page.evaluate(() => { window.__mozOpenedUrls = []; window.open = url => window.__mozOpenedUrls.push(url); });
    await page.getByRole('button', { name: 'Partilhar plano' }).click();
    const opened = await page.evaluate(() => window.__mozOpenedUrls[0]);
    expect(opened).toMatch(/^https:\/\/wa\.me\/\?text=/);
  });

  test('mantém o layout utilizável em ecrãs móveis', async ({ page }) => {
    await page.goto('/metas-salao.html');
    const dimensions = await page.evaluate(() => ({
      width: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth
    }));
    expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.width + 1);
    await expect(page.getByRole('button', { name: 'Calcular as minhas metas' })).toBeVisible();
  });
});
