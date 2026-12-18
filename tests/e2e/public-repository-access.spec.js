const { test, expect } = require('./fixtures');

const publicPages = [
  '/',
  '/404.html',
  '/academia.html',
  '/agora.html',
  '/app.html',
  '/caderno-inspiracoes.html',
  '/calculadora-precos.html',
  '/campanhas.html',
  '/cartao-profissional.html',
  '/comunidade.html',
  '/crescer.html',
  '/criador-cartazes.html',
  '/desenvolvedores.html',
  '/ecossistema.html',
  '/ferramentas-profissionais.html',
  '/fidelizacao.html',
  '/gerador-qr.html',
  '/gestao-salao.html',
  '/inspiracoes.html',
  '/kit-captacao-clientes.html',
  '/metas-salao.html',
  '/meu-plano.html',
  '/moz-caixa.html',
  '/moz-cresce.html',
  '/moz-dados-impacto.html',
  '/moz-divulga.html',
  '/moz-emprego.html',
  '/moz-equipa.html',
  '/moz-eventos.html',
  '/moz-fornecedores.html',
  '/moz-impacto.html',
  '/moz-laboratorio.html',
  '/moz-negocios.html',
  '/moz-parceiros.html',
  '/moz-produtos.html',
  '/moz-rede-clientes.html',
  '/moz-talentos.html',
  '/ofertas.html',
  '/oportunidades.html',
  '/parcerias.html',
  '/procedimento.html',
  '/saloes-parceiros.html',
  '/transformacoes.html',
];

test('nenhuma página pública encaminha visitantes para o código-fonte ou repositórios externos', async ({ page }) => {
  for (const path of publicPages) {
    await page.goto(path);
    await expect(
      page.locator('a[href*="github.com" i], a[href*="raw.githubusercontent.com" i], a[href*="gitlab.com" i]'),
      path + ' must not expose source-code or repository links'
    ).toHaveCount(0);
  }
});

test('o portal técnico encaminha todos os interessados apenas para contacto directo', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/desenvolvedores.html');
  await expect(page.getByRole('link', { name: 'Como colaborar' })).toHaveAttribute('href', /^mailto:/);
  await expect(page.getByRole('link', { name: 'Solicitar orientações de colaboração' })).toHaveAttribute('href', /^mailto:/);
  await expect(page.getByRole('link', { name: 'Comunicar uma questão de segurança' })).toHaveAttribute('href', /^mailto:/);
  await expect(page.getByRole('link', { name: 'mozdigitalmarket@gmail.com' }).first()).toHaveAttribute('href', /^mailto:/);
  await expect(page.getByRole('link', { name: 'Contactar para patrocínio, apoio ou aquisição' })).toHaveAttribute('href', /^mailto:/);
  await expect(page.locator('body')).toContainText('Não prometemos financiamento, emprego ou remuneração');
  await expect(page.locator('body')).toContainText('Qualquer acesso técnico será analisado individualmente');
  await expect(page.locator('body')).not.toContainText('Pull Request');
  await expect(page.locator('body')).not.toContainText('GitHub');

  await page.goto('/moz-laboratorio.html');
  await expect(page.getByRole('link', { name: 'Enviar proposta de contribuição' })).toHaveAttribute('href', /^mailto:/);
  await expect(page.getByRole('link', { name: 'Sugerir um desafio' })).toHaveAttribute('href', /^mailto:/);
  // This page intentionally has two distinct contact placements with the same accessible label.
  const sponsorshipContacts = page.getByRole('link', { name: 'Contactar para patrocínio ou apoio' });
  await expect(sponsorshipContacts).toHaveCount(2);
  for (const contact of await sponsorshipContacts.all()) {
    await expect(contact).toHaveAttribute('href', /^mailto:mozdigitalmarket@gmail\.com/);
  }
  await expect(page.locator('body')).toContainText('não fornece ligações públicas ao repositório');
  await expect(page.locator('body')).not.toContainText('Pull Request');
  await expect(page.locator('body')).not.toContainText('GitHub');

  await page.goto('/parcerias.html');
  await expect(page.locator('body')).toContainText('equipa técnica do MOZ SALÕES');
});
