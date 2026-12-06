const { test, expect } = require('@playwright/test');

test.describe('MOZ DIVULGA — kit de divulgação', () => {
  test('apresenta a ferramenta e valida os campos obrigatórios', async ({ page }) => {
    await page.goto('/moz-divulga.html');
    await expect(page).toHaveTitle(/MOZ DIVULGA/);
    await expect(page.getByRole('heading', { name: 'O teu trabalho merece ser visto.' })).toBeVisible();
    await page.getByRole('button', { name: 'Criar a minha divulgação' }).click();
    await expect(page.locator('#status')).toContainText('Preenche o nome');
  });

  test('gera cartaz e código QR com dados válidos', async ({ page }) => {
    await page.goto('/moz-divulga.html');
    await page.locator('#business').fill('Salão Teste');
    await page.locator('#service').fill('Tranças e manicure');
    await page.locator('#price').fill('desde 350 MT');
    await page.locator('#place').fill('Matola, Maputo');
    await page.locator('#url').fill('https://moz-saloes.github.io/MOZ-SALOES/');
    await page.getByRole('button', { name: 'Criar a minha divulgação' }).click();
    await expect(page.locator('#status')).toContainText('Material preparado');
    await expect(page.locator('#download')).toBeEnabled();
    await expect(page.locator('#share')).toBeEnabled();
    await expect(page.locator('#copy')).toBeEnabled();
    await expect(page.locator('#qr')).toBeVisible();
    const qrSrc = await page.locator('#qr').getAttribute('src');
    expect(qrSrc).toMatch(/^data:image\//);
  });

  test('rejeita links que não usam HTTPS', async ({ page }) => {
    await page.goto('/moz-divulga.html');
    await page.locator('#business').fill('Salão Teste');
    await page.locator('#service').fill('Corte');
    await page.locator('#url').fill('http://example.com');
    await page.getByRole('button', { name: 'Criar a minha divulgação' }).click();
    await expect(page.locator('#status')).toContainText('https://');
    await expect(page.locator('#download')).toBeDisabled();
  });
});

test('aceita fotografia local, estilos visuais e mantém exportação 1080 × 1350', async ({ page }) => {
  await page.goto('/moz-divulga.html');
  await page.locator('#business').fill('Salão com Fotografia');
  await page.locator('#service').fill('Tranças');
  await page.locator('#url').fill('https://moz-saloes.github.io/MOZ-SALOES/');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/3ioAAAAASUVORK5CYII=', 'base64');
  await page.locator('#photo').setInputFiles({ name: 'trabalho.png', mimeType: 'image/png', buffer: png });
  await expect(page.locator('#status')).toContainText('Fotografia carregada');
  await page.locator('#style').selectOption('rose');
  await page.getByRole('button', { name: 'Criar a minha divulgação' }).click();
  await expect(page.locator('#status')).toContainText('Material preparado');
  await expect(page.locator('#poster')).toHaveAttribute('width', '1080');
  await expect(page.locator('#poster')).toHaveAttribute('height', '1350');
});

test('partilha o próprio ficheiro PNG quando o dispositivo suporta Web Share', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: data => Boolean(data?.files?.length) });
    Object.defineProperty(navigator, 'share', { configurable: true, value: async data => { window.__sharedPosterType = data.files?.[0]?.type || ''; } });
  });
  await page.goto('/moz-divulga.html');
  await page.locator('#business').fill('Salão Teste');
  await page.locator('#service').fill('Manicure');
  await page.locator('#url').fill('https://moz-saloes.github.io/MOZ-SALOES/');
  await page.getByRole('button', { name: 'Criar a minha divulgação' }).click();
  await page.getByRole('button', { name: 'Partilhar nas redes sociais' }).click();
  await expect.poll(() => page.evaluate(() => window.__sharedPosterType)).toBe('image/png');
});

test('publica o PNG na galeria do salão autenticado usando o bucket e RLS existentes', async ({ page }) => {
  const ownerId = '11111111-1111-4111-8111-111111111111';
  const salonId = '22222222-2222-4222-8222-222222222222';
  await page.addInitScript(({ ownerId, salonId }) => {
    window.supabase = { createClient: () => ({
      auth: {
        getSession: async () => ({ data: { session: { user: { id: ownerId } } }, error: null }),
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } })
      },
      from: table => ({
        select: () => ({ eq() { return this; }, order: async () => ({ data: table === 'salons' ? [{ id: salonId, name: 'Salão Teste', status: 'active' }] : [], error: null }) }),
        insert: async row => { window.__publishedRow = row; return { error: null }; }
      }),
      storage: { from: bucket => ({
        upload: async (path, blob, options) => { window.__uploaded = { bucket, path, type: blob.type, size: blob.size, options }; return { data: { path }, error: null }; },
        remove: async () => ({ data: [], error: null })
      }) }
    }) };
    // Keep the deterministic mock in place even if the external UMD bundle is requested.
    Object.defineProperty(window, 'supabase', { configurable: false, writable: false, value: window.supabase });
  }, { ownerId, salonId });
  await page.route('**/*supabase-js@2*', route => route.abort());
  await page.goto('/moz-divulga.html');
  await expect(page.locator('#publish')).toBeDisabled();
  await expect(page.locator('#publishStatus')).toContainText('A imagem ficará visível');
  await page.locator('#business').fill('Salão Teste');
  await page.locator('#service').fill('Tranças');
  await page.locator('#url').fill('https://moz-saloes.github.io/MOZ-SALOES/');
  await page.getByRole('button', { name: 'Criar a minha divulgação' }).click();
  await expect(page.locator('#publish')).toBeEnabled();
  await page.getByRole('button', { name: 'Publicar cartaz no perfil' }).click();
  await expect(page.locator('#publishStatus')).toContainText('Cartaz publicado');
  const uploaded = await page.evaluate(() => window.__uploaded);
  const inserted = await page.evaluate(() => window.__publishedRow);
  expect(uploaded.bucket).toBe('salon-images');
  expect(uploaded.path).toMatch(new RegExp('^' + ownerId + '/' + salonId + '/'));
  expect(['image/png','image/webp','image/jpeg']).toContain(uploaded.type);
  expect(uploaded.size).toBeLessThanOrEqual(5 * 1024 * 1024);
  expect(inserted.salon_id).toBe(salonId);
  expect(inserted.image_path).toBe(uploaded.path);
});

test('exige regenerar o cartaz depois de alterar os dados', async ({ page }) => {
  await page.goto('/moz-divulga.html');
  await page.locator('#business').fill('Salão Teste');
  await page.locator('#service').fill('Manicure');
  await page.locator('#url').fill('https://moz-saloes.github.io/MOZ-SALOES/');
  await page.getByRole('button', { name: 'Criar a minha divulgação' }).click();
  await expect(page.locator('#download')).toBeEnabled();
  await page.locator('#price').fill('500 MT');
  await expect(page.locator('#download')).toBeDisabled();
  await expect(page.locator('#share')).toBeDisabled();
  await expect(page.locator('#status')).toContainText('Cria novamente o cartaz');
});

test('cria sugestões publicitárias editáveis e permite escolher composição visual', async ({ page }) => {
  await page.goto('/moz-divulga.html');
  await page.locator('#business').fill('Studio Beleza');
  await page.locator('#service').fill('Tranças africanas');
  await page.locator('#price').fill('desde 1.500 MT');
  await page.locator('#url').fill('https://moz-saloes.github.io/MOZ-SALOES/');
  await page.getByRole('button', { name: 'Sugerir texto publicitário' }).click();
  await expect(page.locator('#headline')).toHaveValue('Realça a tua beleza');
  await expect(page.locator('#cta')).toHaveValue('Reserva o teu horário hoje');
  await expect(page.locator('#message')).toHaveValue(/Tranças africanas/);
  await expect(page.locator('#download')).toBeDisabled();
  await page.locator('#layout').selectOption('bold');
  await page.getByRole('button', { name: 'Criar a minha divulgação' }).click();
  await expect(page.locator('#download')).toBeEnabled();
  await expect(page.locator('#poster')).toHaveAttribute('width', '1080');
  await expect(page.locator('#poster')).toHaveAttribute('height', '1350');
});

test('prepara a imagem para Instagram e Estado sem afirmar publicação automática', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: data => Boolean(data?.files?.length) });
    Object.defineProperty(navigator, 'share', { configurable: true, value: async data => { window.__socialShare = { type: data.files?.[0]?.type || '', name: data.files?.[0]?.name || '' }; } });
  });
  await page.goto('/moz-divulga.html');
  await page.locator('#business').fill('Salão Teste');
  await page.locator('#service').fill('Manicure');
  await page.locator('#url').fill('https://moz-saloes.github.io/MOZ-SALOES/');
  await expect(page.locator('#instagram')).toBeDisabled();
  await page.getByRole('button', { name: 'Criar a minha divulgação' }).click();
  await page.getByRole('button', { name: 'Preparar imagem para Instagram' }).click();
  await expect.poll(() => page.evaluate(() => window.__socialShare?.type)).toBe('image/png');
  await expect(page.locator('#status')).toContainText('Confirma a publicação em Instagram');
  await page.getByRole('button', { name: 'Preparar para Estado do WhatsApp' }).click();
  await expect(page.locator('#status')).toContainText('Confirma a publicação em Estado do WhatsApp');
});
