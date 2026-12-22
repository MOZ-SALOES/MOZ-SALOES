const CACHE_NAME='moz-saloes-shell-v52';
const IMAGE_CACHE_NAME='moz-saloes-public-images-v1';
const MAX_CACHED_IMAGES=250;
const OFFLINE_URL='./offline.html';
const CORE_FILES=['./','./index.html','./comunidade.html','./app.js','./password-security.js','./salon-map.js','./cartao-profissional.html','./vendor/qrcodejs/qrcode.min.js','./push-config.js','./push-notifications.js','./comparador.js','./manifest.webmanifest','./favicon.svg','./pwa-icon-maskable.svg','./criador-cartazes.html','./calculadora-precos.html','./ecossistema.html','./desenvolvedores.html','./saloes-parceiros.html','./agora.html','./parcerias.html','./oportunidades.html','./crescer.html','./moz-parceiros.html','./moz-negocios.html','./moz-impacto.html','./moz-laboratorio.html','./moz-produtos.html','./moz-fornecedores.html','./moz-talentos.html','./moz-emprego.html','./transformacoes.html','./ferramentas-profissionais.html','./moz-cresce.html','./moz-eventos.html','./moz-equipa.html','./moz-caixa.html','./moz-rede-clientes.html','./moz-cresce-suite.js','./kit-captacao-clientes.html','./meu-plano.html','./inspiracoes.html','./caderno-inspiracoes.html','./gerador-qr.html','./gestao-salao.html','./fidelizacao.html','./academia.html','./campanhas.html','./ofertas.html','./qrcode.js','./moz-divulga.html','./app.html','./app-shell.js','./app-shell.css','./app.webmanifest','./procedimento.html',OFFLINE_URL];
const ESSENTIAL_FILES=['./','./index.html','./app.js','./password-security.js','./push-config.js','./push-notifications.js','./comparador.js','./manifest.webmanifest','./favicon.svg',OFFLINE_URL];
const OPTIONAL_FILES=CORE_FILES.filter(file=>!ESSENTIAL_FILES.includes(file));

self.addEventListener('install',event=>{
 event.waitUntil(
  caches.open(CACHE_NAME)
   .then(cache=>cache.addAll(ESSENTIAL_FILES).then(()=>cache))
   .then(cache=>Promise.allSettled(OPTIONAL_FILES.map(file=>cache.add(file))))
   .then(()=>self.skipWaiting())
 );
});

self.addEventListener('activate',event=>{
 event.waitUntil(
  caches.keys()
   .then(keys=>Promise.all(
    keys.filter(key=>key.startsWith('moz-saloes-shell-')&&key!==CACHE_NAME)
     .map(key=>caches.delete(key))
   ))
   .then(()=>self.clients.claim())
 );
});

self.addEventListener('message',event=>{
 if(event.data?.type==='SKIP_WAITING')self.skipWaiting();
});

self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;

 const url=new URL(request.url);

 // Fotografias públicas dos salões: cache local persistente para evitar descarregar
 // repetidamente os mesmos ficheiros da Supabase em cada visita.
 // Os caminhos são imutáveis (UUID); não interceptar APIs, autenticação ou uploads.
 if(
  request.destination==='image' &&
  url.hostname==='wxwbxvvjsgmsrukdfmzq.supabase.co' &&
  /^\/storage\/v1\/object\/public\/salon-images\//.test(url.pathname)
 ){
  event.respondWith((async()=>{
   const cache=await caches.open(IMAGE_CACHE_NAME);
   const cached=await cache.match(request);
   if(cached)return cached;
   const response=await fetch(request);
   if(response.ok && (response.type==='cors'||response.type==='basic')){
    await cache.put(request,response.clone());
    const keys=await cache.keys();
    if(keys.length>MAX_CACHED_IMAGES){
     await Promise.all(keys.slice(0,keys.length-MAX_CACHED_IMAGES).map(key=>cache.delete(key)));
    }
   }
   return response;
  })());
  return;
 }

 if(url.origin!==self.location.origin)return;
 if(!url.pathname.startsWith(new URL('./',self.registration.scope).pathname))return;

 if(request.mode==='navigate'){
  event.respondWith(
   fetch(request,{cache:'no-store'}).then(async response=>{
    if(response.ok){
     const copy=response.clone();
     const scopePath=new URL('./',self.registration.scope).pathname;
     const isHome=url.pathname===scopePath||url.pathname===new URL('./index.html',self.registration.scope).pathname;
     const cache=await caches.open(CACHE_NAME);
     const writes=[];
     if(!url.search)writes.push(cache.put(request,copy.clone()));
     if(isHome)writes.push(cache.put('./index.html',copy.clone()));
     await Promise.all(writes);
    }
    return response;
   }).catch(async()=>{
    const cache=await caches.open(CACHE_NAME);
    return (await cache.match(request))
     ||(await cache.match('./index.html'))
     ||(await cache.match(OFFLINE_URL));
   })
  );
  return;
 }

 const isStaticAsset=/\.(?:webmanifest|svg|png|jpe?g|webp|gif|css|js|woff2?|ttf|otf)$/i.test(url.pathname);
 if(isStaticAsset){
  event.respondWith((async()=>{
   const cache=await caches.open(CACHE_NAME);
   const cached=await cache.match(request);
   const network=fetch(request,{cache:'no-store'}).then(response=>{
    if(response.ok&&response.type==='basic')cache.put(request,response.clone());
    return response;
   }).catch(()=>cached||Response.error());
   return cached||network;
  })());
 }
});

self.addEventListener('notificationclick',event=>{
 event.notification.close();
 const target=new URL(event.notification.data?.url||'./#owner',self.registration.scope).href;
 event.waitUntil((async()=>{
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  for(const client of windows){
   if('focus' in client){
    if('navigate' in client)await client.navigate(target);
    return client.focus();
   }
  }
  if(self.clients.openWindow)return self.clients.openWindow(target);
 })());
});

self.addEventListener('push',event=>{
 let payload={};
 try{payload=event.data?event.data.json():{};}catch{payload={};}
 const title=String(payload.title||'MOZ SALÕES').slice(0,100);
 const body=String(payload.body||'Tens uma nova notificação. Abre o MOZ SALÕES para consultar.').slice(0,180);
 const rawUrl=typeof payload.url==='string'?payload.url:'./#owner';
 let target='./#owner';
 try{const parsed=new URL(rawUrl,self.registration.scope);if(parsed.origin===self.location.origin&&parsed.pathname.startsWith(new URL('./',self.registration.scope).pathname))target=parsed.href;}catch{}
 const options={body,icon:'./favicon.svg',badge:'./favicon.svg',tag:String(payload.tag||'moz-saloes-notification').slice(0,100),data:{url:target},vibrate:[90,45,90]};
 event.waitUntil(self.registration.showNotification(title,options));
});
