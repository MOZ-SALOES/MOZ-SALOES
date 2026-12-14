const { test, expect } = require('@playwright/test');

test('MOZ EMPREGO page presents search and all employment workflows', async ({ page }) => {
 await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', route => route.fulfill({contentType:'application/javascript',body:`window.supabase={createClient:()=>({auth:{getUser:()=>Promise.resolve({data:{user:null}}),onAuthStateChange:()=>{}},from:(table)=>({select(){return this},eq(){return this},order(){return this},limit(){return this},then(resolve){resolve({data:table==='beauty_job_listings'?[{id:'job-123',title:'Trancista',description:'Oportunidade para profissional com experiência em tranças.',category:'Trancista',work_type:'Tempo inteiro',province:'Maputo Cidade',district:'Maputo',neighborhood:'Polana',salary_mzn:12000,vacancies:1,application_deadline:null,created_at:'2026-12-07',salons:{name:'Salão Teste'}}]:[],error:null})}})})}`}));
 await page.goto('/moz-emprego.html?vaga=job-123');
 await expect(page).toHaveTitle(/MOZ EMPREGO/i);
 await expect(page.getByRole('heading',{name:/próximo passo da tua carreira/i})).toBeVisible();
 await expect(page.locator('#filters')).toBeVisible();
 await expect(page.locator('.job')).toContainText('Trancista');
 await expect(page.locator('.share-job')).toBeVisible();
 await expect(page.locator('.job')).toHaveClass(/shared-job/);
 await expect(page.locator('#category option')).toContainText(['Trancista','Barbeiro/a','Manicure']);
 await page.getByRole('link',{name:'Publicar uma vaga'}).click();
 await expect(page.locator('#jobForm')).toBeVisible();
 await page.getByRole('button',{name:'Encontrar vagas'}).click();
 await page.getByRole('button',{name:'As minhas candidaturas'}).click();
 await expect(page.locator('#myApplications')).toContainText(/Inicia sessão/);
 await page.getByRole('button',{name:'Candidaturas recebidas'}).click();
 await expect(page.locator('#receivedApplications')).toContainText(/Inicia sessão/);
});

test('MOZ EMPREGO is included in the offline shell and sitemap', async ({ page }) => {
 await page.goto('/');
 const sw=await (await page.request.get('/sw.js')).text();
 expect(sw).toContain("'./moz-emprego.html'");
 const sitemap=await (await page.request.get('/sitemap.xml')).text();
 expect(sitemap).toContain('/moz-emprego.html');
});

test('MOZ EMPREGO shares a direct link to the selected vacancy through the clipboard fallback', async ({ page }) => {
 // Install the clipboard stub before application scripts execute. Chromium exposes
 // clipboard/share through Navigator.prototype, so overriding the instance after
 // navigation can leave the native accessor in place and make this test flaky.
 await page.addInitScript(() => {
  const proto = Object.getPrototypeOf(navigator);
  Object.defineProperty(proto, 'share', { configurable: true, value: undefined });
  Object.defineProperty(proto, 'clipboard', {
   configurable: true,
   value: { writeText: async value => { window.__copiedMozUrl = value; } }
  });
 });
 await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', route => route.fulfill({
  contentType: 'application/javascript',
  body: "window.supabase={createClient:()=>({auth:{getUser:()=>Promise.resolve({data:{user:null}}),onAuthStateChange:()=>{}},from:(table)=>({select(){return this},eq(){return this},order(){return this},limit(){return this},then(resolve){resolve({data:table==='beauty_job_listings'?[{id:'job-123',title:'Trancista',description:'Oportunidade para profissional com experiência em tranças.',category:'Trancista',work_type:'Tempo inteiro',province:'Maputo Cidade',district:'Maputo',neighborhood:'Polana',salary_mzn:12000,vacancies:1,application_deadline:null,created_at:'2026-12-07',salons:{name:'Salão Teste'}}]:[],error:null})}})})}"
 }));
 await page.goto('/moz-emprego.html');
 await expect(page.locator('.job')).toContainText('Trancista');
 await expect(page.locator('.share-job')).toBeVisible();
 await page.locator('.share-job').click();
 await expect.poll(() => page.evaluate(() => window.__copiedMozUrl || null)).toBeTruthy();
 const sharedUrl = new URL(await page.evaluate(() => window.__copiedMozUrl));
 expect(sharedUrl.searchParams.get('vaga')).toBe('job-123');
 expect(sharedUrl.hash).toBe('#vagas');
 await expect(page.locator('#count')).toContainText('Link da vaga copiado');
});
