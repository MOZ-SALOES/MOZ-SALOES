const { test: base, expect } = require('@playwright/test');

// E2E browser tests must never use production Supabase data or storage.
// Per-test page routing supplies deterministic read fixtures and blocks writes.
const tinyPng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/0S8AAAAASUVORK5CYII=',
  'base64'
);

const categoryRows = [
  { id: '00000000-0000-4000-8000-000000000101', name: 'Cabelo', slug: 'cabelo', sort_order: 1, active: true },
  { id: '00000000-0000-4000-8000-000000000102', name: 'Unhas', slug: 'unhas', sort_order: 2, active: true },
  { id: '00000000-0000-4000-8000-000000000103', name: 'Barbearia', slug: 'barbearia', sort_order: 3, active: true },
  { id: '00000000-0000-4000-8000-000000000104', name: 'Maquilhagem', slug: 'maquilhagem', sort_order: 4, active: true },
];

const salonId = '00000000-0000-4000-8000-000000000201';
const salonRows = [{
  id: salonId,
  owner_id: null,
  name: 'Salão de Teste MOZ',
  status: 'active',
  description: 'Perfil fictício usado apenas nos testes automatizados.',
  category_id: categoryRows[0].id,
  phone: null,
  whatsapp: null,
  email: null,
  province: 'Maputo Cidade',
  district: 'KaMpfumo',
  municipality: 'Maputo',
  city: 'Maputo',
  neighborhood: 'Polana',
  address: null,
  latitude: -25.9692,
  longitude: 32.5732,
  provider_type: 'salon',
  service_mode: 'at_location',
  service_address: null,
  service_areas: [],
  experience_years: 3,
  specialties: [],
  certificates: null,
  languages: ['Português'],
  facebook_url: null,
  instagram_url: null,
  tiktok_url: null,
  youtube_url: null,
  brand_primary: null,
  brand_secondary: null,
  brand_accent: null,
  brand_surface: null,
  brand_style: null,
  brand_layout: null,
}];

const serviceRows = [
  { id: '00000000-0000-4000-8000-000000000301', salon_id: salonId, category_id: categoryRows[0].id, name: 'Tranças', price_mzn: 500, active: true, duration_minutes: 60, price_type: 'fixed', procedure_details: null },
  { id: '00000000-0000-4000-8000-000000000302', salon_id: salonId, category_id: categoryRows[1].id, name: 'Manicure', price_mzn: 300, active: true, duration_minutes: 45, price_type: 'fixed', procedure_details: null },
];

function fixtureRows(table) {
  if (table === 'categories') return categoryRows;
  if (table === 'salons') return salonRows;
  if (table === 'services') return serviceRows;
  return [];
}

function applySimpleFilters(rows, url) {
  let result = rows.slice();
  for (const [key, expression] of url.searchParams.entries()) {
    if (['select', 'order', 'limit', 'offset', 'or', 'and', 'on_conflict'].includes(key)) continue;
    if (expression.startsWith('eq.')) {
      const expected = expression.slice(3);
      result = result.filter(row => String(row[key] ?? '') === expected);
    } else if (expression === 'is.null') {
      result = result.filter(row => row[key] == null);
    } else if (expression === 'not.is.null') {
      result = result.filter(row => row[key] != null);
    } else if (expression.startsWith('in.(')) {
      const values = expression.slice(4, -1).split(',').map(value => value.replace(/^"|"$/g, ''));
      result = result.filter(row => values.includes(String(row[key] ?? '')));
    }
  }
  return result;
}

const test = base.extend({
  supabaseEgressGuard: [async ({ context }, use) => {
    await context.route('**/rest/v1/**', async route => {
      const request = route.request();
      const method = request.method();
      const headers = {
        'access-control-allow-origin': '*',
        'access-control-allow-methods': 'GET,HEAD,POST,PUT,PATCH,DELETE,OPTIONS',
        'access-control-allow-headers': 'apikey,authorization,content-type,prefer,range,accept-profile,content-profile,x-client-info,x-upsert',
        'cache-control': 'no-store',
        'content-type': 'application/json',
        'x-moz-e2e-fixture': '1',
      };

      if (method === 'OPTIONS') {
        await route.fulfill({ status: 204, headers, body: '' });
        return;
      }
      if (method !== 'GET' && method !== 'HEAD') {
        await route.fulfill({
          status: 403,
          headers,
          body: JSON.stringify({ message: 'E2E: escrita na Supabase de produção bloqueada.' }),
        });
        return;
      }

      const url = new URL(request.url());
      const table = url.pathname.split('/').pop();
      const rows = applySimpleFilters(fixtureRows(table), url);
      headers['content-range'] = rows.length ? '0-' + (rows.length - 1) + '/' + rows.length : '*/0';
      const accept = request.headers()['accept'] || '';

      if (accept.includes('application/vnd.pgrst.object+json')) {
        if (rows.length !== 1) {
          await route.fulfill({
            status: 406,
            headers,
            body: JSON.stringify({
              code: 'PGRST116',
              details: 'The result contains ' + rows.length + ' rows',
              hint: null,
              message: 'JSON object requested, multiple (or no) rows returned',
            }),
          });
          return;
        }
        await route.fulfill({ status: 200, headers, body: JSON.stringify(rows[0]) });
        return;
      }

      await route.fulfill({
        status: 200,
        headers,
        body: method === 'HEAD' ? '' : JSON.stringify(rows),
      });
    });

    // Block any Storage operation other than the public image fixture below.
    await context.route('**/storage/v1/**', async route => {
      await route.fulfill({
        status: 403,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'E2E: acesso à Storage de produção bloqueado.' }),
      });
    });
    await context.route('**/storage/v1/object/public/salon-images/**', async route => {
      if (route.request().method() !== 'GET') {
        await route.fulfill({ status: 403, body: 'E2E storage writes are blocked.' });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'image/png',
        headers: { 'cache-control': 'no-store', 'x-moz-e2e-fixture': '1' },
        body: tinyPng,
      });
    });

    await use();
  }, { auto: true }],
});

module.exports = { test, expect };
