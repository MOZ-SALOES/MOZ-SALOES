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
  for (const selector of [
    '.owner-service-included',
    '.owner-service-technique',
    '.owner-service-materials',
    '.owner-service-preparation',
    '.owner-service-aftercare',
    '.owner-service-category-details',
  ]) {
    await expect(page.locator(selector).first()).toBeAttached();
    await expect(page.locator(selector).first()).toHaveAttribute('maxlength');
  }
  await expect(page.getByText('Detalhes específicos da categoria', { exact: true }).first()).toBeAttached();

  const response = await page.request.get('/app.js');
  expect(response.ok()).toBeTruthy();
  const source = await response.text();
  expect(source).toContain('duration_minutes:x.duration');
  expect(source).toContain('procedure_details:Object.fromEntries');
  expect(source).toContain('description:x.details');
  expect(source).toContain('category_attributes:Object.fromEntries');
  expect(source).toContain('service?.duration_minutes');
  expect(source).toContain('service?.procedure_details?.description');
  expect(source).toContain('x.procedure_details?.description');
  expect(source).toContain("x.price_type==='from'");
  expect(source).toContain('function formatServiceDuration(value)');
  expect(source).toContain("hours===1?'hora':'horas'");
  expect(source).toContain("return minutes+' min'");
  expect(source).toContain("return hours+' '+(hours===1?'hora':'horas')");
  expect(source).toContain("+' e '+remaining+' min'");

  const migration = fs.readFileSync(path.join(__dirname, '../../supabase/migrations/20261216185519_add_service_procedure_details.sql'), 'utf8');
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

test('public procedure detail page loads safely and exposes real salon actions', async ({ page }) => {
  const response = await page.request.get('/procedimento.html?id=00000000-0000-0000-0000-000000000000');
  expect(response.ok()).toBeTruthy();
  const html = await response.text();
  expect(html).toContain('Ficha do procedimento');
  expect(html).toContain("from('services').select");
  expect(html).toContain("from('salons').select");
  expect(html).toContain('category_details');
  expect(html).toContain('solicitar marcação');
  expect(html).toContain('Contactar pelo WhatsApp');
  expect(html).toContain("#saloes");
  await page.goto('/procedimento.html');
  await expect(page.locator('#content')).toContainText('identificador de serviço válido');
});

test('public salon service cards link to their individual procedure sheet', async ({ page }) => {
  await page.goto('/');
  const response = await page.request.get('/app.js');
  const source = await response.text();
  expect(source).toContain('./procedimento.html?id=');
  expect(source).toContain('Ver ficha completa');
  expect(source).toContain('category_details:x.category_details');
  expect(source).toContain('aftercare:x.aftercare');
  expect(source).toContain('function categoryAttributeDefinitions(category)');
  expect(source).toContain("return [['style','Estilo ou modelo'],['length','Comprimento'],['technique','Técnica de aplicação']");
  expect(source).toContain("return [['nail_type','Tipo de serviço/unha']");
  expect(source).toContain('category_attributes:Object.fromEntries');
  expect(source).toContain('function procedureDetailsSummary(details)');
  expect(source).toContain('safe(procedureDetailsSummary(s.procedure_details)||\'Sem descrição adicional\')');
  expect(source).toContain('category_attributes:x.category_attributes');
});

test('category selection generates the correct procedure-specific fields', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto('/');
  await page.locator('#enterMozSite').click();
  await expect(page.locator('#mozIntro')).toBeHidden();
  await page.locator('#ownerSection').evaluate(node => { node.hidden = false; });
  await page.locator('#ownerDashboard').evaluate(node => { node.hidden = false; });
  // O catálogo de serviços está dentro do gestor de salões, que também só é
  // mostrado após autenticação. Expor esse contentor como parte do cenário
  // de teste, sem alterar a lógica de produção nem simular credenciais.
  await page.locator('#ownerSalonManager').evaluate(node => { node.hidden = false; });
  // Abrir as definições pelo controlo público, tal como o proprietário faria.
  await page.locator('#ownerSettingsToggle').click();
  await expect(page.locator('#ownerSettingsHub')).toBeVisible();
  const category = page.locator('.owner-service-category').first();
  await category.evaluate(select => {
    const option = document.createElement('option');
    option.value = 'test-hair';
    option.textContent = 'Tranças e cabelo';
    select.append(option);
  });
  await category.selectOption('test-hair');
  const fields = page.locator('.owner-service-category-fields').first();
  await expect(fields).toContainText('Estilo ou modelo');
  await expect(fields).toContainText('Comprimento');
  await expect(fields).toContainText('Técnica de aplicação');
  const lengthField = fields.locator('input[data-category-attribute="length"]');
  await expect(lengthField).toBeVisible();
  await lengthField.fill('Médio');

  await category.evaluate(select => {
    const option = document.createElement('option');
    option.value = 'test-nails';
    option.textContent = 'Manicure e pedicure';
    select.append(option);
  });
  await category.selectOption('test-nails');
  await expect(fields).toContainText('Tipo de serviço/unha');
  await expect(fields).toContainText('Acabamento ou formato');
  await expect(fields).toContainText('Decoração ou nail art');
  await expect(fields.locator('input[data-category-attribute="length"]')).toHaveValue('Médio');
  const dimensions = await page.evaluate(() => {
    const viewport = document.documentElement.clientWidth;
    const offenders = [...document.querySelectorAll('body *')].map(node => {
      const rect = node.getBoundingClientRect();
      const style = getComputedStyle(node);
      return {tag:node.tagName.toLowerCase(),id:node.id||'',className:typeof node.className==='string'?node.className:'',text:(node.textContent||'').trim().slice(0,70),left:Math.round(rect.left),right:Math.round(rect.right),width:Math.round(rect.width),scrollWidth:node.scrollWidth,clientWidth:node.clientWidth,position:style.position,minWidth:style.minWidth,display:style.display,hasClientRects:node.getClientRects().length>0};
    }).filter(item => item.hasClientRects && (item.scrollWidth > item.clientWidth + 1 || item.right > viewport + 1 || item.left < -1 || item.width > viewport + 1))
      .sort((a,b)=>Math.max(b.scrollWidth-b.clientWidth,b.right-viewport)-Math.max(a.scrollWidth-a.clientWidth,a.right-viewport)).slice(0,25);
    return {viewport,document:document.documentElement.scrollWidth,offenders};
  });
  console.log('[mobile-overflow-diagnostic]', JSON.stringify(dimensions));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport + 1);
});
