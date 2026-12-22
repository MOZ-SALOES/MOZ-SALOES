const { test, expect } = require('@playwright/test');

const CORE_ROUTES = [
  './',
  './procedimento.html',
  './cartao-profissional.html',
  './ferramentas-profissionais.html',
  './moz-emprego.html',
  './moz-negocios.html',
  './comunidade.html',
  './manifest.webmanifest',
  './app.webmanifest',
  './pwa-icon-maskable.svg',
  './sw.js',
];

test('published site serves every core public route', async ({ request }) => {
  for (const route of CORE_ROUTES) {
    await expect.poll(async () => {
      const response = await request.get(route);
      return response.status();
    }, { message: 'Published route ' + route + ' must return HTTP 200', timeout: 60000 }).toBe(200);
  }
});

test('published PWA manifests expose a working maskable icon', async ({ request }) => {
  for (const route of ['./manifest.webmanifest', './app.webmanifest']) {
    const response = await request.get(route);
    expect(response.ok()).toBeTruthy();
    const manifest = await response.json();
    const icon = manifest.icons.find(item => item.purpose === 'maskable');
    expect(icon).toEqual(expect.objectContaining({
      src: './pwa-icon-maskable.svg',
      sizes: '512x512',
      type: 'image/svg+xml'
    }));
  }
  const icon = await request.get('./pwa-icon-maskable.svg');
  expect(icon.ok()).toBeTruthy();
  expect(await icon.text()).toContain('MOZ SALÕES');
});

test('published service worker keeps API traffic outside the image cache', async ({ request }) => {
  const response = await request.get('./sw.js');
  expect(response.ok()).toBeTruthy();
  const source = await response.text();
  expect(source).toContain('moz-saloes-public-images-v1');
  expect(source).toContain("request.destination==='image'");
  expect(source).toContain('salon-images');
  expect(source).toContain("if(url.origin!==self.location.origin)return");
  expect(source).toContain("moz-saloes-shell-v52");
});
