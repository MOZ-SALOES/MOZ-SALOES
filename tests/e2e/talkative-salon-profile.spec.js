const { test, expect } = require('@playwright/test');

test.describe('Talkative public salon profiles', () => {
  test('SEO profile generator offers guided WhatsApp conversation topics', async ({ page }) => {
    await page.goto('/');
    const response = await page.request.get('/scripts/generate-salon-pages.mjs');
    expect(response.ok()).toBeTruthy();
    const source = await response.text();

    expect(source).toContain('conversationTopics');
    expect(source).toContain('Serviços e preços');
    expect(source).toContain('Vagas e horários');
    expect(source).toContain('Conhecer o espaço');
    expect(source).toContain('Marcar atendimento');
    expect(source).toContain('https://wa.me/\' + phone + \'?text=\' + encodeURIComponent');
    expect(source).toContain('target="_blank" rel="noopener noreferrer"');
    expect(source).toContain('A mensagem abre no WhatsApp para a enviares quando estiveres pronto.');
  });

  test('conversation prompts do not claim to be live chat or send messages automatically', async ({ page }) => {
    await page.goto('/');
    const response = await page.request.get('/scripts/generate-salon-pages.mjs');
    const source = await response.text();

    expect(source).toContain('const conversationCard = phone');
    expect(source).toContain(': \'\';');
    expect(source).not.toContain('sendMessage(');
    expect(source).not.toContain('fetch(\'https://wa.me');
  });

  test('conversation topics have a single-column mobile layout', async ({ page }) => {
    await page.goto('/');
    const response = await page.request.get('/scripts/generate-salon-pages.mjs');
    const source = await response.text();

    expect(source).toContain('.conversation-prompts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))');
    expect(source).toContain('.conversation-prompts{grid-template-columns:1fr}');
    expect(source).toContain('aria-labelledby="conversationTitle"');
  });
});
