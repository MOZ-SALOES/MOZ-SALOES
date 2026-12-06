const { test, expect } = require('@playwright/test');

test('MOZ Produtos is linked from the professional tools menu', async ({ page }) => {
  await page.goto('/');
  await page.locator('#enterMozSite').click();
  await expect(page.locator('#mozIntro')).toBeHidden();
  await page.locator('#mozToolsMenu > summary').click();
  await expect(page.locator('#mozToolsMenu a[href="./moz-produtos.html"]')).toBeVisible();
});

test('MOZ Produtos saves quotations locally and compares unit prices', async ({ page }) => {
  await page.goto('/moz-produtos.html');
  await expect(page).toHaveTitle(/MOZ PRODUTOS/i);
  await expect(page.locator('body')).toContainText(/não são enviadas para o MOZ SALÕES/i);
  await expect(page.locator('#quoteList .empty')).toBeVisible();

  const addQuote = async (supplier, price, date) => {
    await page.locator('#product').fill('Champô profissional 1 L');
    await page.locator('#category').selectOption('Champôs e cuidados capilares');
    await page.locator('#supplier').fill(supplier);
    await page.locator('#price').fill(String(price));
    await page.locator('#quantity').fill('1');
    await page.locator('#unit').selectOption('litro');
    await page.locator('#province').selectOption('Maputo Cidade');
    await page.locator('#date').fill(date);
    await page.locator('#saveBtn').click();
  };

  await addQuote('Loja A', 500, '2026-12-04');
  await addQuote('Loja B', 420, '2026-12-05');

  await expect(page.locator('#totalCount')).toHaveText('2');
  await expect(page.locator('#productCount')).toHaveText('1');
  await expect(page.locator('#compareBox')).toBeVisible();
  await expect(page.locator('#compareRows')).toContainText('Loja B');
  await expect(page.locator('#quoteList')).toContainText('420,00 MT / litro');
  await expect(page.locator('#quoteList')).toContainText('Melhor cotação deste produto');

  await page.reload();
  await expect(page.locator('#totalCount')).toHaveText('2');
  await page.locator('#search').fill('Loja A');
  await expect(page.locator('#quoteList')).toContainText('Loja A');
  await expect(page.locator('#quoteList')).not.toContainText('Loja B');
});

test('MOZ Produtos validates required values and can export its records', async ({ page }) => {
  await page.goto('/moz-produtos.html');
  await page.locator('#product').fill('Creme de tratamento');
  await page.locator('#category').selectOption('Tintas e tratamentos');
  await page.locator('#supplier').fill('Fornecedor de teste');
  await page.locator('#price').fill('350');
  await page.locator('#quantity').fill('2');
  await page.locator('#unit').selectOption('unidade');
  await page.locator('#date').fill('2026-12-05');
  await page.locator('#saveBtn').click();
  await expect(page.locator('#totalCount')).toHaveText('1');

  const downloadPromise = page.waitForEvent('download');
  await page.locator('#exportBtn').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('moz-produtos-cotacoes.csv');
});

test('MOZ Produtos keeps quotations separated between signed-in accounts', async ({ page }) => {
  await page.goto('/moz-produtos.html');
  const accountA = '11111111-1111-4111-8111-111111111111';
  const accountB = '22222222-2222-4222-8222-222222222222';
  const setAccount = id => page.evaluate(id => localStorage.setItem('sb-wxwbxvvjsgmsrukdfmzq-auth-token', JSON.stringify({ user: { id } })), id);
  await setAccount(accountA);
  await page.reload();
  await page.locator('#product').fill('Produto privado A');
  await page.locator('#category').selectOption('Champôs e cuidados capilares');
  await page.locator('#supplier').fill('Fornecedor A');
  await page.locator('#price').fill('200');
  await page.locator('#quantity').fill('1');
  await page.locator('#unit').selectOption('litro');
  await page.locator('#date').fill('2026-12-06');
  await page.locator('#saveBtn').click();
  await setAccount(accountB);
  await page.reload();
  await expect(page.locator('#totalCount')).toHaveText('0');
  await setAccount(accountA);
  await page.reload();
  await expect(page.locator('#quoteList')).toContainText('Produto privado A');
});
