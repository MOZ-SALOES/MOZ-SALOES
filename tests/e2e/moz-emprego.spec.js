const { test, expect } = require('@playwright/test');

test('MOZ EMPREGO page presents search and all employment workflows', async ({ page }) => {
 await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', route => route.fulfill({contentType:'application/javascript',body:`window.supabase={createClient:()=>({auth:{getUser:()=>Promise.resolve({data:{user:null}}),onAuthStateChange:()=>{}},from:()=>({select(){return this},eq(){return this},order(){return this},limit(){return this},then(resolve){resolve({data:[],error:null})}})})}`}));
 await page.goto('/moz-emprego.html');
 await expect(page).toHaveTitle(/MOZ EMPREGO/i);
 await expect(page.getByRole('heading',{name:/próximo passo da tua carreira/i})).toBeVisible();
 await expect(page.locator('#filters')).toBeVisible();
 await expect(page.locator('#category option')).toContainText(['Trancista','Barbeiro/a','Manicure']);
 await page.getByRole('button',{name:'Publicar vaga'}).click();
 await expect(page.locator('#jobForm')).toBeVisible();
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
