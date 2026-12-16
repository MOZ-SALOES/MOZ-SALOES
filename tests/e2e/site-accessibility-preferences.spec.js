const { test, expect } = require('@playwright/test');

async function openSettings(page) {
  await page.goto('/');
  const intro = page.locator('#mozIntro');
  if (await intro.isVisible()) await page.locator('#enterMozSite').click();
  const summary = page.locator('#mozSettingsSummary');
  if (await page.locator('#mozThemeSelect').isHidden()) await summary.click();
  await expect(page.locator('#mozThemeSelect')).toBeVisible();
}

test('site preferences are accessible, applied and persisted after reload', async ({ page }) => {
  await openSettings(page);
  await expect(page.getByLabel('Aparência')).toHaveValue('system');
  await expect(page.getByLabel('Tamanho do texto')).toHaveValue('normal');
  await expect(page.getByLabel('Contraste')).toHaveValue('normal');
  await expect(page.getByLabel('Animações')).toBeChecked();

  await page.getByLabel('Aparência').selectOption('dark');
  await page.getByLabel('Tamanho do texto').selectOption('large');
  await page.getByLabel('Contraste').selectOption('high');
  await page.getByLabel('Animações').uncheck();

  await expect(page.locator('html')).toHaveAttribute('data-moz-theme', 'dark');
  await expect(page.locator('html')).toHaveAttribute('data-moz-text-size', 'large');
  await expect(page.locator('html')).toHaveAttribute('data-moz-contrast', 'high');
  await expect(page.locator('html')).toHaveAttribute('data-moz-motion', 'off');
  await expect(page.locator('#mozPreferencesStatus')).toContainText('guardadas');

  await page.reload();
  await openSettings(page);
  await expect(page.getByLabel('Aparência')).toHaveValue('dark');
  await expect(page.getByLabel('Tamanho do texto')).toHaveValue('large');
  await expect(page.getByLabel('Contraste')).toHaveValue('high');
  await expect(page.getByLabel('Animações')).not.toBeChecked();
});

test('automatic theme follows system changes until the user chooses a fixed theme', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await openSettings(page);
  await expect(page.locator('html')).toHaveAttribute('data-moz-theme', 'dark');

  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('html')).toHaveAttribute('data-moz-theme', 'light');

  await page.getByLabel('Aparência').selectOption('dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('html')).toHaveAttribute('data-moz-theme', 'dark');
});

test('reduced-motion device preference always takes priority over the site toggle', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openSettings(page);
  await page.getByLabel('Animações').check();
  await expect(page.getByLabel('Animações')).toBeChecked();
  await expect(page.locator('html')).toHaveAttribute('data-moz-motion', 'off');

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(page.locator('html')).toHaveAttribute('data-moz-motion', 'on');
});

test('reset restores defaults without changing the selected language', async ({ page }) => {
  await openSettings(page);
  await page.locator('#mozLanguageSelect').selectOption('en');
  await page.getByLabel('Aparência').selectOption('dark');
  await page.getByLabel('Tamanho do texto').selectOption('large');
  await page.getByLabel('Contraste').selectOption('high');
  await page.getByLabel('Animações').uncheck();

  await page.getByRole('button', { name: 'Repor definições' }).click();
  await expect(page.getByLabel('Aparência')).toHaveValue('system');
  await expect(page.getByLabel('Tamanho do texto')).toHaveValue('normal');
  await expect(page.getByLabel('Contraste')).toHaveValue('normal');
  await expect(page.getByLabel('Animações')).toBeChecked();
  await expect(page.locator('#mozLanguageSelect')).toHaveValue('en');
  await expect(page.locator('#mozPreferencesStatus')).toContainText('repostas');
});

test('invalid saved preferences fall back safely without breaking the homepage', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem(
    'moz-saloes-site-preferences-v1',
    JSON.stringify({ theme: 'neon', textSize: 'huge', contrast: 'invisible', motion: 'yes' })
  ));
  await openSettings(page);
  await expect(page.getByLabel('Aparência')).toHaveValue('system');
  await expect(page.getByLabel('Tamanho do texto')).toHaveValue('normal');
  await expect(page.getByLabel('Contraste')).toHaveValue('normal');
  await expect(page.getByLabel('Animações')).toBeChecked();
  await expect(page.locator('#q')).toBeVisible();
});

test('preference controls remain keyboard-operable and fit a 320px screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/');
  if (await page.locator('#mozIntro').isVisible()) await page.locator('#enterMozSite').click();

  await page.locator('#mozSettingsSummary').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Aparência')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Repor definições' })).toBeVisible();

  const dimensions = await page.evaluate(() => {
    const viewport = document.documentElement.clientWidth;
    const offenders = [...document.querySelectorAll('body *')].map(node => {
      const rect = node.getBoundingClientRect();
      const style = getComputedStyle(node);
      return {tag:node.tagName.toLowerCase(),id:node.id||'',className:typeof node.className==='string'?node.className:'',text:(node.textContent||'').trim().slice(0,70),left:Math.round(rect.left),right:Math.round(rect.right),width:Math.round(rect.width),scrollWidth:node.scrollWidth,clientWidth:node.clientWidth,position:style.position,display:style.display,hasClientRects:node.getClientRects().length>0};
    }).filter(item => item.hasClientRects && (item.scrollWidth > item.clientWidth + 1 || item.right > viewport + 1 || item.left < -1 || item.width > viewport + 1))
      .sort((a,b)=>Math.max(b.scrollWidth-b.clientWidth,b.right-viewport)-Math.max(a.scrollWidth-a.clientWidth,a.right-viewport)).slice(0,25);
    return {viewport,content:document.documentElement.scrollWidth,panel:document.querySelector('.moz-language-panel').getBoundingClientRect().width,offenders};
  });
  console.log('[settings-overflow-diagnostic]', JSON.stringify(dimensions));
  expect(dimensions.content, JSON.stringify(dimensions.offenders)).toBeLessThanOrEqual(dimensions.viewport);
  expect(dimensions.panel, JSON.stringify(dimensions.offenders)).toBeLessThanOrEqual(dimensions.viewport);
});

test('site preferences synchronize across tabs', async ({ page, context }) => {
  await openSettings(page);
  const second = await context.newPage();
  await second.goto('/');
  await page.getByLabel('Aparência').selectOption('dark');
  await second.evaluate(() => window.dispatchEvent(new StorageEvent('storage', {
    key: 'moz-saloes-site-preferences-v1',
    newValue: localStorage.getItem('moz-saloes-site-preferences-v1')
  })));
  await expect(second.locator('html')).toHaveAttribute('data-moz-theme', 'dark');
});

test('settings storage failure is communicated and does not block preferences for the session', async ({ page }) => {
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'moz-saloes-site-preferences-v1') throw new DOMException('Storage disabled', 'QuotaExceededError');
      return original.call(this, key, value);
    };
  });
  await openSettings(page);
  await page.getByLabel('Aparência').selectOption('dark');
  await expect(page.locator('html')).toHaveAttribute('data-moz-theme', 'dark');
  await expect(page.locator('#mozPreferencesStatus')).toContainText('armazenamento local não está disponível');
});
