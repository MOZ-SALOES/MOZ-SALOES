const { test, expect } = require('@playwright/test');

const publicPages = [
  '/',
  '/ecossistema.html',
  '/desenvolvedores.html',
  '/moz-impacto.html',
  '/moz-laboratorio.html',
  '/oportunidades.html',
  '/parcerias.html',
];

test('páginas públicas não expõem ligações directas ao repositório GitHub', async ({ page }) => {
  for (const path of publicPages) {
    await page.goto(path);
    await expect(page.locator('a[href*="github.com"]'), path + ' must not expose repository links').toHaveCount(0);
  }
});

test('programadores e colaboradores têm contactos funcionais sem sair para o repositório', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/desenvolvedores.html');
  await expect(page.getByRole('link', { name: 'Como colaborar' })).toHaveAttribute('href', /^mailto:/);
  await expect(page.getByRole('link', { name: 'Solicitar orientações de colaboração' })).toHaveAttribute('href', /^mailto:/);
  await expect(page.getByRole('link', { name: 'Comunicar uma questão de segurança' })).toHaveAttribute('href', /^mailto:/);

  await page.goto('/moz-laboratorio.html');
  await expect(page.getByRole('link', { name: 'Enviar proposta de contribuição' })).toHaveAttribute('href', /^mailto:/);
  await expect(page.getByRole('link', { name: 'Sugerir um desafio' })).toHaveAttribute('href', /^mailto:/);

  await page.goto('/parcerias.html');
  await expect(page.locator('body')).toContainText('equipa técnica do MOZ SALÕES');
});
