
if(!window.supabase?.createClient){
 const dot=document.getElementById('dot'),status=document.getElementById('status'),detail=document.getElementById('detail'),retry=document.getElementById('retryConnection');
 if(dot)dot.className='dot err';
 if(status)status.textContent='Não foi possível carregar o módulo de ligação';
 if(detail)detail.textContent='Verifica a Internet e tenta novamente.';
 if(retry){retry.hidden=false;retry.onclick=()=>location.reload();}
 document.getElementById('count').textContent='Directório temporariamente indisponível';
 document.getElementById('results').innerHTML='<div class="empty">Não foi possível iniciar a ligação ao directório. Verifica a Internet e tenta novamente.</div>';
}else{
'use strict';
// Booking counter-proposals rely on migration 20261206075616 and its RLS transition guard.
const SUPABASE_URL='https://wxwbxvvjsgmsrukdfmzq.supabase.co';
const SUPABASE_PUBLISHABLE_KEY='sb_publishable_W7Kyr0OpmOnGqApgnK8Oyg_uyT7RiXB';
const ADMIN_NAME='Silda';
async function verifyNewPassword(password,notify){const result=await window.MozPasswordSecurity?.check(password);if(result?.compromised){notify('Esta palavra-passe consta numa lista pública de palavras-passe expostas. Escolhe outra.','error');return false;}if(!result?.checked)return window.confirm('Não foi possível consultar a lista gratuita de palavras-passe expostas. Queres continuar sem esta verificação?');return true;}
// Não interromper pedidos legítimos após 15 segundos: a rede móvel pode ser lenta.
let realtimeCircuitOpen=false;
function stopRealtimeReconnects(){if(realtimeCircuitOpen)return;realtimeCircuitOpen=true;try{supabaseClient.realtime.disconnect();}catch(error){console.warn('A sincronização em tempo real foi suspensa:',error);}if(typeof stopAppointmentPolling==='function')stopAppointmentPolling();if(userNotificationPollTimer){clearInterval(userNotificationPollTimer);userNotificationPollTimer=null;}}
const supabaseClient=window.supabaseClient=window.supabase.createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,{db:{retry:false},auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const $=id=>document.getElementById(id);
const state={salons:[],services:[],categories:[],images:[],hours:[],promotions:[]};
let smartMaxPrice=null;
let nearbyCoordinates=null;
let sharedSalonId=new URLSearchParams(window.location.search).get('salao');
let publicRealtimeChannel=null,publicRealtimeTimer=null;
const pendingPublicRealtimeTables=new Set();
function schedulePublicRealtimeRefresh(table){
 pendingPublicRealtimeTables.add(table);
 clearTimeout(publicRealtimeTimer);
 publicRealtimeTimer=setTimeout(async()=>{
  const changed=[...pendingPublicRealtimeTables];pendingPublicRealtimeTables.clear();
  try{
   if(changed.includes('directory')||changed.some(t=>['salons','services','categories','salon_images','promotions'].includes(t)))await init(true);
   if((changed.includes('directory')||changed.includes('salons'))&&ownerSession?.user)await refreshOwnerLiveData();
   if(changed.includes('appointments')&&ownerSession?.user)await refreshAppointmentFeed();
  }catch(error){console.warn('Actualização em tempo real:',error);}
 },250);
}
function connectPublicRealtime(){
 if(publicRealtimeChannel||realtimeCircuitOpen)return;
 let channel=supabaseClient.channel('moz-saloes:public');
 channel=channel.on('broadcast',{event:'directory_changed'},()=>schedulePublicRealtimeRefresh('directory'));
 channel=channel.on('postgres_changes',{event:'*',schema:'public',table:'appointments'},()=>schedulePublicRealtimeRefresh('appointments'));
 channel=channel.on('postgres_changes',{event:'*',schema:'public',table:'promotions'},()=>schedulePublicRealtimeRefresh('promotions'));
 publicRealtimeChannel=channel.subscribe(status=>{
  if(status==='SUBSCRIBED'){
   $('detail').textContent='Directório sincronizado. As alterações aparecem automaticamente.';
  }else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'){
   stopRealtimeReconnects();
   $('detail').textContent='A sincronização em tempo real foi suspensa após uma falha. O directório continua disponível e pode ser actualizado manualmente.';
  }
 });
}

function salonIllustration(s){
 const slug=String(s.slug||s.name||'salon');let h=0;for(const ch of slug)h=(h*31+ch.charCodeAt(0))>>>0;
 const colors=[['#142b55','#d9b56d'],['#3b244e','#e8b7ca'],['#174b49','#b6d9c6'],['#50312a','#e6c39b'],['#283b63','#b7c7e8']][h%5];
 const n=safe(s.name||'Salão').slice(0,38);const type=/barber|barbearia|mancave|gentleman|tchetcho|clays|ctrl|zizou/i.test(slug)?'barber':/mani|pedi|unha/i.test(slug)?'nails':/cabelo|hair|belle|afriki/i.test(slug)?'hair':'beauty';
 let art=type==='barber'?'<path d="M175 70v110M195 70v110" stroke="#fff" stroke-width="12"/><path d="M175 80l20 14-20 14 20 14-20 14 20 14" stroke="#d85c56" stroke-width="9" fill="none"/><path d="M95 102l42 42m0-42l-42 42" stroke="#fff" stroke-width="8" stroke-linecap="round"/>':type==='nails'?'<rect x="112" y="73" width="56" height="92" rx="13" fill="#f4d4dc"/><rect x="125" y="48" width="30" height="30" rx="5" fill="#fff"/><path d="M140 95c-20 20-17 45 0 55 17-10 20-35 0-55z" fill="#bd6687"/>':type==='hair'?'<path d="M90 155c-15-85 30-120 75-110 45 10 55 55 35 110l-18 18H108z" fill="#211a24"/><ellipse cx="145" cy="125" rx="38" ry="49" fill="#d9a27d"/><path d="M106 115c10-48 73-54 84-5-25-10-50-18-84 5z" fill="#211a24"/>':'<path d="M145 55c-50 0-65 42-58 85 5 34 24 54 58 65 34-11 53-31 58-65 7-43-8-85-58-85z" fill="#e9bd9b"/><path d="M88 117c-4-61 35-83 68-79 43 5 60 36 47 82-18-27-35-39-58-40-23 0-39 15-57 37z" fill="#2b1d26"/><path d="M120 145q25 18 50 0" stroke="#8d4d4b" stroke-width="5" fill="none" stroke-linecap="round"/>';
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 220"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="'+colors[0]+'"/><stop offset="1" stop-color="'+colors[1]+'"/></linearGradient></defs><rect width="320" height="220" fill="url(#g)"/><circle cx="145" cy="116" r="88" fill="#ffffff" opacity=".12"/>'+art+'<path d="M0 187h320v33H0z" fill="#0d1830" opacity=".42"/><text x="160" y="207" text-anchor="middle" font-family="Arial,sans-serif" font-size="12" font-weight="700" fill="#fff">'+n.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</text></svg>';
 return 'data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(svg);
}
function salonPhoto(s){const row=state.images.find(x=>x.salon_id===s.id&&x.image_path);if(!row)return {src:salonIllustration(s),label:'Imagem ilustrativa'};const src=/^https?:\/\//i.test(row.image_path)?row.image_path:supabaseClient.storage.from('salon-images').getPublicUrl(row.image_path).data.publicUrl;return {src,label:row.caption||'Fotografia do estabelecimento'};}

function safe(value){
 return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function procedureDetailsSummary(details){
 if(!details||typeof details!=='object')return '';
 const labels={description:'Descrição',included:'Inclui',technique:'Técnica',materials:'Materiais',preparation:'Preparação',aftercare:'Cuidados posteriores',category_details:'Detalhes da categoria',notes:'Observações'};
 const parts=Object.entries(labels).filter(([key])=>String(details[key]||'').trim()).map(([key,label])=>label+': '+String(details[key]).trim());
 if(details.category_attributes&&typeof details.category_attributes==='object'){
  Object.entries(details.category_attributes).filter(([,value])=>String(value||'').trim()).forEach(([key,value])=>parts.push(key+': '+String(value).trim()));
 }
 return parts.join(' · ');
}
function formatServiceDuration(value){
 const minutes=Number(value);
 if(!Number.isInteger(minutes)||minutes<5||minutes>1440)return 'Duração por confirmar';
 const hours=Math.floor(minutes/60),remaining=minutes%60;
 if(!hours)return minutes+' min';
 if(!remaining)return hours+' '+(hours===1?'hora':'horas');
 return hours+' '+(hours===1?'hora':'horas')+' e '+remaining+' min';
}
function adminMessage(message,type='info'){
 const box=$('adminMessage');box.textContent=message;
 box.className='admin-message'+(type==='error'?' error':type==='success'?' success':'');box.hidden=false;
}
function openAdminSection(){
 $('ownerSection').hidden=true;
 $('adminSection').hidden=false;
 if(location.hash!=='#silda-acesso')history.replaceState(null,'',location.pathname+location.search+'#silda-acesso');
 $('adminSection').scrollIntoView({behavior:'smooth',block:'start'});
}
let adminLoginVisible=false;
function showAdminSession(isAdmin){
 $('adminLoginForm').hidden=isAdmin||!adminLoginVisible;
 $('adminAccessToggle').hidden=isAdmin||adminLoginVisible;
 $('adminDashboard').hidden=!isAdmin;
 if(isAdmin)adminLoginVisible=false;
}
$('adminAccessToggle').addEventListener('click',()=>{
 adminLoginVisible=true;
 showAdminSession(false);
 $('adminLoginForm').scrollIntoView({behavior:'smooth',block:'center'});
 $('adminName').focus();
});
async function verifyAdminSession(session){
 if(!session?.user){showAdminSession(false);return;}
 const {data,error}=await supabaseClient.from('profiles').select('id,full_name,email,role').eq('id',session.user.id).maybeSingle();
 if(error||!data||data.role!=='admin'||String(data.email||'').toLowerCase()!==String(session.user.email||'').toLowerCase()){
  await supabaseClient.auth.signOut();
  showAdminSession(false);
  adminMessage('Esta conta não está autorizada para administrar a plataforma.','error');
  return;
 }
 showAdminSession(true);
 window.mozAdminReady=true;
 $('adminWelcome').textContent='Bem-vinda, '+(data.full_name||ADMIN_NAME)+'. A identidade foi confirmada pelo Supabase.';
 window.dispatchEvent(new Event('moz-admin-ready'));
 $('adminSection').hidden=false;
 if(location.hash!=='#silda-acesso')history.replaceState(null,'',location.pathname+location.search+'#silda-acesso');
}
// A entrada administrativa não é apresentada na navegação pública. Aceder pelo endereço reservado #silda-acesso.
$('adminLoginForm').addEventListener('submit',async event=>{
 event.preventDefault();
 const name=$('adminName').value.trim().toLocaleLowerCase('pt');
 const email=$('adminEmail').value.trim().toLowerCase();
 const password=$('adminPassword').value;
 if(name!=='silda'||!email||!password){adminMessage('Confirma o nome, email e palavra-passe da conta administradora.','error');return;}
 if(location.protocol==='file:'){adminMessage('O acesso exige que o site esteja publicado num endereço HTTPS autorizado no Supabase.','error');return;}
 const button=$('adminSubmit');button.disabled=true;button.textContent='A verificar…';
 try{
  const {error}=await supabaseClient.auth.signInWithPassword({email,password});
  if(error)throw error;
  const {data:{session}}=await supabaseClient.auth.getSession();
  await verifyAdminSession(session);
 }catch(error){
  adminMessage('Não foi possível entrar: '+(error.message||'confirma o email e a palavra-passe'),'error');
 }finally{button.disabled=false;button.textContent='Entrar no painel';}
});
$('adminForgotPassword').addEventListener('click',async()=>{
 const email=$('adminEmail').value.trim().toLowerCase();
 if(!email){adminMessage('Introduz primeiro o email da conta administradora.','error');return;}
 const button=$('adminForgotPassword');button.disabled=true;
 try{
  const {error}=await supabaseClient.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname+'?admin-recovery=1'});
  if(error)throw error;
  adminMessage('Se a conta existir, receberás um email para definir uma nova palavra-passe. Usa esse link apenas para recuperar o acesso.','success');
 }catch(error){adminMessage('Não foi possível enviar a recuperação: '+(error.message||'erro de autenticação'),'error');}
 finally{button.disabled=false;}
});
$('adminRecoveryForm').addEventListener('submit',async event=>{
 event.preventDefault();
 const password=$('adminNewPassword').value,confirm=$('adminConfirmPassword').value;
 if(password.length<8){adminMessage('A nova palavra-passe deve ter pelo menos 8 caracteres.','error');return;}
 if(password!==confirm){adminMessage('As palavras-passe não coincidem.','error');return;}
 const button=$('adminRecoverySubmit');button.disabled=true;button.textContent='A guardar…';
 try{
  if(!await verifyNewPassword(password,adminMessage))return;
  const {error}=await supabaseClient.auth.updateUser({password});
  if(error)throw error;
  $('adminRecoveryForm').hidden=true;adminLoginVisible=false;showAdminSession(false);
  $('adminNewPassword').value='';$('adminConfirmPassword').value='';
  adminMessage('Palavra-passe administrativa actualizada. Já podes entrar novamente.','success');
  await supabaseClient.auth.signOut();
 }catch(error){adminMessage('Não foi possível actualizar a palavra-passe: '+(error.message||'erro de autenticação'),'error');}
 finally{button.disabled=false;button.textContent='Guardar nova palavra-passe';}
});
$('adminLogout').addEventListener('click',async()=>{
 const {error}=await supabaseClient.auth.signOut();
 if(error){adminMessage('Não foi possível terminar a sessão: '+error.message,'error');return;}
 adminLoginVisible=false;showAdminSession(false);$('adminLoginForm').reset();adminMessage('Sessão terminada com segurança. Para voltar, selecciona «Entrar como administrador».','success');
});
supabaseClient.auth.onAuthStateChange((event,session)=>{
 if(event==='SIGNED_OUT'){$('ownerNav').hidden=false;$('ownerAccountNav').hidden=true;stopAppointmentPolling();stopUserNotificationSync();adminLoginVisible=false;showAdminSession(false);$('adminLoginForm').reset();ownerSession=null;restoreAnonymousFavorites();leaveOwnerWorkspace();$('ownerMessage').hidden=true;history.replaceState(null,'',location.pathname+location.search+'#saloes');window.setTimeout(()=>{if(!ownerSession)init();},0);}
 if(event==='PASSWORD_RECOVERY'){
  if(new URLSearchParams(location.search).get('admin-recovery')==='1'||location.hash==='#silda-acesso'){
   $('adminSection').hidden=false;adminLoginVisible=false;showAdminSession(false);$('adminRecoveryForm').hidden=false;$('adminAccessToggle').hidden=true;
   adminMessage('Define uma nova palavra-passe para a conta administrativa.','success');
  }else{
   enterOwnerWorkspace();$('ownerLoginForm').hidden=true;$('ownerRecoveryForm').hidden=false;
   ownerMessage('Link de recuperação validado. Define uma nova palavra-passe.','info');
   $('ownerSection').scrollIntoView({behavior:'smooth',block:'start'});
  }
 }
 if(event==='SIGNED_IN'&&session?.user)window.setTimeout(()=>{
  // O evento pode chegar antes de signInWithPassword terminar. Verificar a sessão
  // novamente dentro do timeout evita abrir o mesmo painel duas vezes em paralelo.
  if(location.hash==='#silda-acesso')verifyAdminSession(session);
  else if(ownerSession?.user?.id!==session.user.id)loadOwnerDashboard(session);
 },0);
});
// O directório público não deve ficar bloqueado pela leitura da sessão de autenticação.
 // O temporizador deixa o script terminar de declarar as funções e variáveis antes de iniciar o directório.
 window.setTimeout(()=>{init();},0);
 supabaseClient.auth.getSession().then(({data,error})=>{
  if(error){adminMessage('Não foi possível verificar a sessão: '+error.message,'error');return;}
  if(data?.session){
   if(location.hash==='#silda-acesso')verifyAdminSession(data.session);
   else loadOwnerDashboard(data.session);
  }
 }).catch(error=>console.warn('Não foi possível verificar a sessão neste momento:',error));
const recoveryParams=new URLSearchParams(location.search);
const recoveryHash=new URLSearchParams(location.hash.replace(/^#/,''));
const ownerRecoveryRequested=recoveryParams.get('owner-recovery')==='1'||recoveryHash.get('type')==='recovery';
if(location.hash==='#silda-acesso'||recoveryParams.get('admin-recovery')==='1')$('adminSection').hidden=false;
if(location.hash==='#owner'||location.hash==='#registar-servicos'||ownerRecoveryRequested){
 $('ownerSection').hidden=false;
 if(ownerRecoveryRequested){
  $('ownerLoginForm').hidden=true;
  $('ownerRecoveryForm').hidden=false;
  ownerMessage('A validar o link de recuperação. Se o link for válido, define aqui a nova palavra-passe.','info');
 }
}


let ownerSession=null, pendingBookingSalonId=null, bookingSalonId=null, publishSalonIntent=false, publishServiceIntent=location.hash==='#registar-servicos';
let appointmentPollTimer=null, appointmentPollBusy=false, appointmentPollUserId=null, appointmentPollSalonIds=[], appointmentKnownPendingIds=new Set(), appointmentHasLoaded=false;
let userNotificationChannel=null,userNotificationPollTimer=null,userNotificationUserId=null,userNotificationRows=[],userNotificationLoading=false;
// Evita que o clique em «Entrar» e o evento SIGNED_IN carreguem o mesmo painel em simultâneo.
let ownerDashboardLoadPromise=null, ownerDashboardLoadUserId=null;
function ownerMessage(message,type='info'){
 const box=$('ownerMessage');box.textContent=message;
 box.className='owner-message'+(type==='error'?' error':type==='success'?' success':'');box.hidden=false;
}
async function openOwnerSection(){
 $('adminSection').hidden=true;
 $('ownerSection').hidden=false;
 if(location.hash!=='#owner')history.replaceState(null,'',location.pathname+location.search+'#owner');
 $('ownerSection').scrollIntoView({behavior:'smooth',block:'start'});
 if(ownerSession?.user){await loadOwnerDashboard(ownerSession);return;}
 const {data}=await supabaseClient.auth.getSession();
 if(data?.session)await loadOwnerDashboard(data.session);
}
function ownerPhone(value){
 return normalizeMozPhone(value);
}
function enterOwnerWorkspace(){
 document.body.classList.add('owner-workspace');
 $('ownerSection').hidden=false;$('adminSection').hidden=true;$('bookingSection').hidden=true;
 $('ownerSectionTitle').textContent='Painel do proprietário';
 $('ownerSectionIntro').textContent='Esta é a tua área privada. Só aparecem os teus salões, serviços, marcações e dados da tua conta.';
 $('ownerLogoutBtn').textContent='Terminar sessão';
 document.title='MOZ SALÕES — Painel privado';
 if(location.hash!=='#owner')history.replaceState(null,'',location.pathname+location.search+'#owner');
 if(publicRealtimeChannel){supabaseClient.removeChannel(publicRealtimeChannel);publicRealtimeChannel=null;}
 clearTimeout(publicRealtimeTimer);pendingPublicRealtimeTables.clear();
}
async function browsePublicDirectory(){
 const {data,error}=await supabaseClient.auth.getSession();
 if(error){ownerMessage('Não foi possível confirmar a sessão: '+error.message,'error');return;}
 // Mantém a sessão autenticada: apenas muda da área privada para o directório público.
 ownerSession=data?.session||null;
 document.body.classList.remove('owner-workspace');
 $('ownerSection').hidden=true;
 $('adminSection').hidden=true;
 $('bookingSection').hidden=true;
 $('ownerNav').hidden=!ownerSession?.user;$('ownerAccountNav').hidden=!ownerSession?.user;
 document.title='MOZ SALÕES — Directório de salões de Moçambique';
 history.replaceState(null,'',location.pathname+location.search+'#saloes');
 $('saloes').scrollIntoView({behavior:'smooth',block:'start'});
 await init();
}
function leaveOwnerWorkspace(){
 stopUserNotificationSync();
 document.body.classList.remove('owner-workspace');
 $('ownerSection').hidden=true;$('ownerDashboard').hidden=true;$('ownerLoginForm').hidden=false;
 // Ao sair, repor sempre o formulário em modo de entrada. Evita que uma conta
 // criada anteriormente deixe o formulário preso no modo «Criar conta».
 setOwnerAuthMode('login');
 $('ownerLoginForm').reset();
 document.title='MOZ SALÕES — Directório de salões de Moçambique';
}
async function loadOwnerDashboard(session){
 if(!session?.user)return;
 const userId=session.user.id;
 if(ownerDashboardLoadPromise&&ownerDashboardLoadUserId===userId)return ownerDashboardLoadPromise;
 ownerDashboardLoadUserId=userId;
 ownerDashboardLoadPromise=loadOwnerDashboardInternal(session);
 try{return await ownerDashboardLoadPromise;}
 finally{if(ownerDashboardLoadUserId===userId){ownerDashboardLoadPromise=null;ownerDashboardLoadUserId=null;}}
}
async function loadOwnerDashboardInternal(session){
 if(!session?.user)return;
 ownerSession=session;
 syncFavoriteSalonIds(session.user.id);
 startUserNotificationSync(session.user.id);
 refreshOwnerNotificationPermissionState();
 $('ownerSection').hidden=false;
 $('ownerLoginForm').hidden=true;
 $('ownerDashboard').hidden=false;
 $('ownerIdentity').textContent='Sessão: '+(session.user.email||'proprietário');
 $('ownerNav').hidden=true;$('ownerAccountNav').hidden=false;
 enterOwnerWorkspace();
 $('ownerMessage').hidden=true;
 $('ownerSalonList').innerHTML='<span class="owner-muted">A carregar os teus salões…</span>';
 try{
  const [{data:profile,error:profileError},{data:salons,error:salonError}]=await Promise.all([
   supabaseClient.from('profiles').select('id,full_name,role').eq('id',session.user.id).maybeSingle(),
   supabaseClient.from('salons').select('id,owner_id,name,status,description,phone,whatsapp,email,province,district,municipality,city,neighborhood,address,latitude,longitude,provider_type,service_mode,service_address,service_areas,experience_years,specialties,certificates,languages,brand_primary,brand_secondary,brand_accent,brand_surface,brand_style,brand_layout').eq('owner_id',session.user.id).order('created_at',{ascending:false})
  ]);
  if(profileError)throw new Error('Não foi possível confirmar o perfil da conta: '+profileError.message);
  if(salonError)throw new Error('Não foi possível carregar os teus salões: '+salonError.message);
  // Uma resposta atrasada nunca pode reabrir o painel depois de o utilizador sair.
  if(ownerSession?.user?.id!==session.user.id)return;
  if(profile?.role==='admin'){
   leaveOwnerWorkspace();
   openAdminSection();
   await verifyAdminSession(session);
   return;
  }
  ownerProfilesCache=salons||[];
  await loadSalonSocialLinks(ownerProfilesCache);
  const hasOwnerProfiles=ownerProfilesCache.length>0;
  $('ownerSectionTitle').textContent=hasOwnerProfiles?'Painel do proprietário':'Painel da tua conta';
  $('ownerSectionIntro').textContent=hasOwnerProfiles?'Gere os teus salões, serviços, marcações e notificações num espaço privado.':'Consulta as tuas marcações, acompanha respostas dos salões e gere as notificações da tua conta.';
  const panelKicker=$('ownerDashboard').querySelector('.owner-brand-kicker');if(panelKicker)panelKicker.textContent=hasOwnerProfiles?'PAINEL DO PROPRIETÁRIO':'PAINEL DA CONTA';
  const ownerDisplayName=$('ownerDisplayName');
  const ownerDisplayDescription=$('ownerDisplayDescription');
  const holderName=String(profile?.full_name||session.user.user_metadata?.full_name||session.user.email?.split('@')[0]||'Proprietário').trim();
  if(ownerProfilesCache.length===1){
   ownerDisplayName.textContent=ownerProfilesCache[0].name||holderName;
   ownerDisplayDescription.textContent=ownerProfilesCache[0].description||'Espaço profissional de beleza. Gere os teus serviços, marcações e informações neste painel.';
  }else if(ownerProfilesCache.length>1){
   ownerDisplayName.textContent=holderName;
   ownerDisplayDescription.textContent='Titular de '+ownerProfilesCache.length+' espaços. Gere os teus salões, serviços e marcações num só lugar.';
  }else{
   ownerDisplayName.textContent=holderName;
   ownerDisplayDescription.textContent='O teu espaço profissional começa aqui. Regista o teu salão ou os teus serviços para começares a receber clientes.';
  }
  populateOwnerSettingsSelectors(ownerProfilesCache);
  populateOwnerBrandSelector(ownerProfilesCache);
  fillOwnerPanelPreferences(session.user);
  $('ownerRegistration').hidden=true;
  $('ownerStartCard').hidden=ownerProfilesCache.length>0;
  $('ownerSalonManager').hidden=!ownerProfilesCache.length;
  $('ownerSalonList').innerHTML=ownerProfilesCache.map(s=>'<div class="owner-row"><div><strong>'+safe(s.name)+'</strong><div class="owner-muted">'+safe(s.provider_type==='independent'?'Profissional independente':'Salão')+' · '+safe([s.neighborhood,s.city,s.district,s.province].filter(Boolean).join(', '))+'</div><div class="owner-muted">'+safe(s.provider_type==='independent'?({at_location:'No próprio local',home:'Ao domicílio',both:'No local e ao domicílio'}[s.service_mode]||''): '')+'</div></div><strong>'+safe(s.status==='active'?'Publicado':s.status==='pending'?'A aguardar aprovação':s.status)+'</strong></div>').join('')||'';
  const profileSelect=$('ownerProfileSalon');profileSelect.innerHTML='';
  ownerProfilesCache.forEach(s=>{const o=document.createElement('option');o.value=s.id;o.textContent=s.name;profileSelect.appendChild(o);});
  if(ownerProfilesCache.length)fillOwnerProfileForm(ownerProfilesCache[0]);
  const shareSalon=$('ownerShareSalon');shareSalon.innerHTML='';
  const publishedSalons=ownerProfilesCache.filter(s=>s.status==='active');
  publishedSalons.forEach(s=>{const o=document.createElement('option');o.value=s.id;o.textContent=s.name;shareSalon.appendChild(o);});
  $('ownerShareLinkBtn').disabled=!publishedSalons.length;$('ownerCopyLinkBtn').disabled=!publishedSalons.length;
  $('ownerShareMessage').textContent=publishedSalons.length?'Escolhe o salão e partilha o respectivo link.':'Ainda não tens salões publicados para partilhar.';
  updateOwnerGrowthKit();
  const serviceSalon=$('ownerServiceSalon');serviceSalon.innerHTML='';
  ownerProfilesCache.forEach(s=>{const o=document.createElement('option');o.value=s.id;o.textContent=s.name;serviceSalon.appendChild(o);});
  const promotionSalon=$('ownerPromotionSalon');promotionSalon.innerHTML='';ownerProfilesCache.forEach(s=>{const o=document.createElement('option');o.value=s.id;o.textContent=s.name;promotionSalon.appendChild(o);});
  await refreshOwnerPromotionServices();

  updateOwnerServiceCapacity();
  // Carregamento secundário: uma falha numa secção não impede a entrada no painel.
  const sectionErrors=[];
  try{
   const {data:cats,error:catsError}=await supabaseClient.from('categories').select('id,name').eq('active',true).order('name');
   if(catsError)throw catsError;
   const serviceCategory=$('ownerServiceCategory');
   serviceCategory.innerHTML='<option value="">Sem categoria</option>';
   populateInitialServiceCategories();
   (cats||[]).forEach(cat=>{const o=document.createElement('option');o.value=cat.id;o.textContent=cat.name;serviceCategory.appendChild(o);});
   populateServiceSlotCategories();
  }catch(err){sectionErrors.push('categorias: '+err.message);}
  try{await refreshOwnerServiceList();}catch(err){sectionErrors.push('serviços: '+err.message);}
  const salonIds=ownerProfilesCache.map(x=>x.id);
  try{await loadOwnerPromotions(salonIds);}catch(err){console.warn('Promoções do proprietário indisponíveis:',err);}
  try{await loadOwnerInventory(salonIds);}catch(err){sectionErrors.push('stock: '+err.message);}
  try{
   await loadAppointments(session.user.id,salonIds);
   startAppointmentPolling(session.user.id,salonIds);
  }catch(err){
   $('ownerAppointmentNotice').hidden=false;
   $('ownerAppointmentNotice').textContent='Não foi possível carregar as marcações agora. O teu acesso e os teus salões continuam disponíveis. '+err.message;
   sectionErrors.push('marcações: '+err.message);
  }
  if(sectionErrors.length){
   ownerMessage('Entraste na tua conta. Algumas informações não carregaram: '+sectionErrors.join(' | '),'error');
  }else if(ownerProfilesCache.length){
   ownerMessage('Sessão iniciada. Aqui estão os teus salões e serviços. Não precisas de voltar a registá-los.','success');
  }else{
   ownerMessage('A tua conta está pronta. Podes registar o teu primeiro salão ou serviço.','success');
  }
 }catch(error){
  if(ownerSession?.user?.id!==session.user.id)return;
  enterOwnerWorkspace();
  ownerMessage('A sessão foi iniciada, mas não foi possível carregar os dados principais do painel: '+(error.message||'erro desconhecido')+'. Toca em «Actualizar dados» para tentar novamente.','error');
 }
}
$('ownerBrowseSalonsBtn').addEventListener('click',browsePublicDirectory);
$('ownerLogoutBtn').addEventListener('click',async()=>{
 const button=$('ownerLogoutBtn');button.disabled=true;button.textContent='A terminar sessão…';
 try{
  const {error}=await supabaseClient.auth.signOut();
  if(error)throw error;
  // Fecha imediatamente a área privada; o directório público volta a ficar disponível.
  ownerSession=null;ownerDashboardLoadPromise=null;ownerDashboardLoadUserId=null;
  stopAppointmentPolling();leaveOwnerWorkspace();
  history.replaceState(null,'',location.pathname+location.search+'#saloes');
  // O evento SIGNED_OUT já actualiza o directório; evita fazer duas consultas iguais.
  $('saloes').scrollIntoView({behavior:'smooth',block:'start'});
 }catch(error){ownerMessage('Não foi possível terminar a sessão: '+(error.message||'erro desconhecido'),'error');button.disabled=false;button.textContent='Terminar sessão';}
});

let ownerProfilesCache=[];

// MOZ PERSONALIZA — preferências de painel associadas à conta autenticada.
const ownerPanelDefaults={theme:'light',accent:'#1761b1',density:'comfortable',visible:{notifications:true,summary:true,insights:true,growth:true},shortcuts:['agenda','clients','services'],primaryShortcut:'agenda'};
let ownerPanelPreferences={...ownerPanelDefaults};
function validBrandHex(value,fallback){return /^#[0-9a-f]{6}$/i.test(String(value||''))?String(value).toLowerCase():fallback;}
function salonBrandStyle(s){
 const primary=validBrandHex(s.brand_primary,'#174b91'),secondary=validBrandHex(s.brand_secondary,'#102b63'),accent=validBrandHex(s.brand_accent,'#e8b75a'),surface=validBrandHex(s.brand_surface,'#f5f7fb');
 const style=['classic','minimal','bold'].includes(s.brand_style)?s.brand_style:'classic';
 const layout=['standard','compact','editorial'].includes(s.brand_layout)?s.brand_layout:'standard';
 const has=Boolean(s.brand_primary||s.brand_secondary||s.brand_accent||s.brand_surface||style!=='classic'||layout!=='standard');
 return {className:(has?' salon-brand-'+style+' salon-layout-'+layout:''),style:has?'--salon-brand-primary:'+primary+';--salon-brand-secondary:'+secondary+';--salon-brand-accent:'+accent+';--salon-brand-surface:'+surface+';':''};
}
function updateOwnerBrandPreview(){
 const preview=$('ownerBrandPreview');if(!preview)return;
 const primary=validBrandHex($('ownerBrandPrimary').value,'#174b91'),secondary=validBrandHex($('ownerBrandSecondary').value,'#102b63'),surface=validBrandHex($('ownerBrandSurface').value,'#f5f7fb');
 preview.style.setProperty('--preview-primary',primary);preview.style.setProperty('--preview-secondary',secondary);preview.style.setProperty('--preview-surface',surface);
}
function fillOwnerBrandForm(s){
 if(!s)return;
 $('ownerBrandSalon').value=s.id;
 $('ownerBrandPrimary').value=validBrandHex(s.brand_primary,'#174b91');
 $('ownerBrandSecondary').value=validBrandHex(s.brand_secondary,'#102b63');
 $('ownerBrandAccent').value=validBrandHex(s.brand_accent,'#e8b75a');
 $('ownerBrandSurface').value=validBrandHex(s.brand_surface,'#f5f7fb');
 $('ownerBrandStyle').value=['classic','minimal','bold'].includes(s.brand_style)?s.brand_style:'classic';
 $('ownerBrandLayout').value=['standard','compact','editorial'].includes(s.brand_layout)?s.brand_layout:'standard';
 updateOwnerBrandPreview();
}
function populateOwnerBrandSelector(salons){
 const select=$('ownerBrandSalon');if(!select)return;
 const previous=select.value;select.innerHTML='';
 (salons||[]).forEach(s=>{const option=document.createElement('option');option.value=s.id;option.textContent=s.name;select.appendChild(option);});
 const selected=salons.find(s=>s.id===previous)||salons[0];if(selected)fillOwnerBrandForm(selected);
 select.disabled=!salons.length;
 $('ownerBrandSave').disabled=!salons.length;
 $('ownerBrandStatus').textContent=salons.length?'Escolhe as cores, o estilo e a disposição da página pública do salão.':'Regista primeiro um salão ou perfil profissional para personalizar a sua identidade.';
}
async function saveOwnerBrand(event){
 event.preventDefault();if(!ownerSession?.user)return;
 const id=$('ownerBrandSalon').value,s=ownerProfilesCache.find(item=>item.id===id);
 if(!s||s.owner_id!==ownerSession.user.id){$('ownerBrandStatus').textContent='Este perfil não pertence à tua conta.';return;}
 const button=$('ownerBrandSave');button.disabled=true;button.textContent='A guardar…';
 try{
  const payload={brand_primary:validBrandHex($('ownerBrandPrimary').value,null),brand_secondary:validBrandHex($('ownerBrandSecondary').value,null),brand_accent:validBrandHex($('ownerBrandAccent').value,null),brand_surface:validBrandHex($('ownerBrandSurface').value,null),brand_style:$('ownerBrandStyle').value,brand_layout:$('ownerBrandLayout').value};
  if(!['classic','minimal','bold'].includes(payload.brand_style)||!['standard','compact','editorial'].includes(payload.brand_layout))throw new Error('Escolhe um estilo e uma disposição válidos.');
  const {error}=await supabaseClient.from('salons').update(payload).eq('id',id).eq('owner_id',ownerSession.user.id);if(error)throw error;
  Object.assign(s,payload);$('ownerBrandStatus').textContent='Identidade guardada. A página pública será actualizada com estas escolhas.';
  ownerMessage('Identidade visual do salão actualizada.','success');
  await init(true);
 }catch(error){$('ownerBrandStatus').textContent='Não foi possível guardar a identidade: '+error.message;ownerMessage('Erro ao guardar a identidade: '+error.message,'error');}
 finally{button.disabled=false;button.textContent='Guardar identidade do salão';}
}
async function resetOwnerBrand(){
 const id=$('ownerBrandSalon').value,s=ownerProfilesCache.find(item=>item.id===id);if(!s||!ownerSession?.user||s.owner_id!==ownerSession.user.id)return;
 if(!confirm('Queres repor a aparência original deste perfil?'))return;
 const button=$('ownerBrandReset');button.disabled=true;
 try{
  const payload={brand_primary:null,brand_secondary:null,brand_accent:null,brand_surface:null,brand_style:'classic',brand_layout:'standard'};
  const {error}=await supabaseClient.from('salons').update(payload).eq('id',id).eq('owner_id',ownerSession.user.id);if(error)throw error;
  Object.assign(s,payload);fillOwnerBrandForm(s);$('ownerBrandStatus').textContent='A aparência original foi restaurada.';await init(true);
 }catch(error){$('ownerBrandStatus').textContent='Não foi possível restaurar: '+error.message;}
 finally{button.disabled=false;}
}
function readOwnerPanelForm(){
 const shortcuts=[...document.querySelectorAll('[name="ownerFavoriteShortcut"]:checked')].map(el=>el.value);
 if(!shortcuts.length)shortcuts.push('agenda');
 const primary=$('ownerPrimaryShortcut').value;
 if(!shortcuts.includes(primary))shortcuts.unshift(primary);
 return {theme:$('ownerPanelTheme').value,accent:validBrandHex($('ownerPanelAccent').value,'#1761b1'),density:$('ownerPanelDensity').value,visible:{notifications:$('ownerShowNotifications').checked,summary:$('ownerShowSummary').checked,insights:$('ownerShowInsights').checked,growth:$('ownerShowGrowth').checked},shortcuts:[...new Set(shortcuts)],primaryShortcut:primary};
}
function applyOwnerPanelPreferences(prefs){
 const p={...ownerPanelDefaults,...(prefs||{}),visible:{...ownerPanelDefaults.visible,...(prefs?.visible||{})}};
 ownerPanelPreferences=p;
 const theme=p.theme==='system'?(window.matchMedia?.('(prefers-color-scheme: dark)').matches?'dark':'light'):p.theme;
 document.body.dataset.ownerTheme=['light','dark'].includes(theme)?theme:'light';
 document.body.dataset.ownerDensity=p.density==='compact'?'compact':'comfortable';
 document.body.style.setProperty('--owner-panel-accent',validBrandHex(p.accent,'#1761b1'));
 const visibility={notifications:'ownerNotificationCenter',summary:null,insights:'ownerManagementCenter',growth:'ownerGrowthKit'};
 Object.entries(visibility).forEach(([key,id])=>{
  if(key==='summary'){document.querySelectorAll('[data-owner-customizable="summary"]').forEach(el=>el.hidden=!p.visible.summary);return;}
  const el=$(id);if(el)el.hidden=!p.visible[key];
 });
 const grid=$('ownerFavoriteShortcutGrid');
 if(grid){
  const buttons=[...grid.querySelectorAll('[data-owner-shortcut]')],ordered=[...p.shortcuts,p.primaryShortcut].filter((v,i,a)=>a.indexOf(v)===i);
  buttons.forEach(button=>{const selected=ordered.includes(button.dataset.ownerShortcut);button.hidden=!selected;button.dataset.ownerFavorite=String(selected);});
  ordered.reverse().forEach(key=>{const button=buttons.find(item=>item.dataset.ownerShortcut===key);if(button)grid.prepend(button);});
 }
}
function fillOwnerPanelPreferences(user){
 const p=user?.user_metadata?.moz_saloes_panel||ownerPanelDefaults;
 $('ownerPanelTheme').value=['light','dark','system'].includes(p.theme)?p.theme:'light';
 $('ownerPanelAccent').value=validBrandHex(p.accent,'#1761b1');
 $('ownerPanelDensity').value=p.density==='compact'?'compact':'comfortable';
 $('ownerShowNotifications').checked=p.visible?.notifications!==false;
 $('ownerShowSummary').checked=p.visible?.summary!==false;
 $('ownerShowInsights').checked=p.visible?.insights!==false;
 $('ownerShowGrowth').checked=p.visible?.growth!==false;
 const shortcuts=Array.isArray(p.shortcuts)?p.shortcuts:ownerPanelDefaults.shortcuts;
 document.querySelectorAll('[name="ownerFavoriteShortcut"]').forEach(el=>el.checked=shortcuts.includes(el.value));
 $('ownerPrimaryShortcut').value=['agenda','clients','services','hours','portfolio','profile','promotion'].includes(p.primaryShortcut)?p.primaryShortcut:'agenda';
 applyOwnerPanelPreferences(p);
}

function validatedSalonSocialUrl(raw,hosts,label){
 const value=String(raw||'').trim();if(!value)return null;
 let url;try{url=new URL(value);}catch{throw new Error(label+': introduz um endereço completo começado por https://.');}
 const host=url.hostname.toLowerCase();
 if(url.protocol!=='https:'||url.username||url.password||!hosts.some(domain=>host===domain||host.endsWith('.'+domain)))throw new Error(label+': o endereço não pertence à rede social indicada ou não é seguro.');
 return url.href;
}
let salonSocialSchemaAvailable=false;
async function loadSalonSocialLinks(salons){
 const rows=Array.isArray(salons)?salons:[];
 const fieldset=document.querySelector('.owner-social-fields'),status=document.getElementById('ownerSocialStatus');
 if(!rows.length){if(fieldset){fieldset.disabled=true;if(status)status.textContent='Selecciona um salão publicado para gerir os links.';}return salonSocialSchemaAvailable;}
 try{
  const {data,error}=await supabaseClient.from('salons').select('id,facebook_url,instagram_url,tiktok_url,youtube_url').in('id',rows.map(s=>s.id));
  if(error)throw error;
  const byId=new Map((data||[]).map(item=>[item.id,item]));
  rows.forEach(s=>Object.assign(s,byId.get(s.id)||{}));
  salonSocialSchemaAvailable=true;
  if(fieldset)fieldset.disabled=false;
  if(status)status.textContent='Adiciona apenas os links oficiais das tuas páginas. Nunca introduzas passwords ou códigos de acesso.';
 }catch(error){
  salonSocialSchemaAvailable=false;
  const missingSchema=/PGRST204|42703|column.*does not exist|schema cache/i.test(String(error.message||''));
  if(fieldset)fieldset.disabled=true;
  if(status)status.textContent=missingSchema?'A associação de redes sociais ainda não foi activada na base de dados. O resto do perfil continua disponível.':'Não foi possível verificar a ligação agora. Tenta novamente quando a Internet estiver estável.';
  console.info('Campos de redes sociais indisponíveis; o directório continua a funcionar.',error.message);
 }
 return salonSocialSchemaAvailable;
}
function salonSocialLinksMarkup(s){
 const links=[
  ['Facebook',s.facebook_url,['facebook.com','fb.com']],
  ['Instagram',s.instagram_url,['instagram.com']],
  ['TikTok',s.tiktok_url,['tiktok.com']],
  ['YouTube',s.youtube_url,['youtube.com','youtu.be']]
 ].map(([name,url,hosts])=>{try{const safeUrl=validatedSalonSocialUrl(url,hosts,name);return safeUrl?'<a href="'+safe(safeUrl)+'" target="_blank" rel="noopener noreferrer nofollow">'+name+'</a>':'';}catch{return '';}}).filter(Boolean);
 return links.length?'<nav class="salon-social-links" aria-label="Redes sociais do salão"><strong>Segue-nos:</strong>'+links.join('')+'</nav>':'';
}
function fillOwnerProfileForm(s){
 if(!s)return;
 const fields={ownerProfileName:s.name,ownerProfilePhone:s.phone,ownerProfileWhatsapp:s.whatsapp,ownerProfileEmail:s.email,ownerProfileFacebook:s.facebook_url,ownerProfileInstagram:s.instagram_url,ownerProfileTiktok:s.tiktok_url,ownerProfileYoutube:s.youtube_url,ownerProfileProvince:s.province,ownerProfileDistrict:s.district,ownerProfileCity:s.city,ownerProfileNeighborhood:s.neighborhood,ownerProfileAddress:s.address,ownerProfileDescription:s.description,ownerProfileMode:s.service_mode,ownerProfileServiceAddress:s.service_address,ownerProfileServiceAreas:s.service_areas};
 Object.entries(fields).forEach(([id,value])=>{const el=$(id);if(el)el.value=value||'';});
 $('ownerIndependentEditFields').hidden=s.provider_type!=='independent';
 document.dispatchEvent(new CustomEvent('moz:profile-location-loaded',{detail:{latitude:s.latitude??'',longitude:s.longitude??'',providerType:s.provider_type,serviceMode:s.service_mode}}));
 loadOwnerProfilePhotos(s.id).catch(e=>ownerMessage('Não foi possível carregar fotografias: '+e.message,'error'));
}

const ownerSettingsPhotosLoaded=new Set(),ownerSettingsHoursLoaded=new Set();
const ownerSettingsPhotosPending=new Map(),ownerSettingsHoursPending=new Map();
function loadOwnerSettingsPhotosOnce(id){
 if(!id||ownerSettingsPhotosLoaded.has(id))return Promise.resolve();
 if(ownerSettingsPhotosPending.has(id))return ownerSettingsPhotosPending.get(id);
 const task=loadOwnerSettingsPhotos(id).then(()=>ownerSettingsPhotosLoaded.add(id)).finally(()=>ownerSettingsPhotosPending.delete(id));
 ownerSettingsPhotosPending.set(id,task);return task;
}
function loadOwnerHoursOnce(id){
 if(!id||ownerSettingsHoursLoaded.has(id))return Promise.resolve();
 if(ownerSettingsHoursPending.has(id))return ownerSettingsHoursPending.get(id);
 const task=loadOwnerHours(id).then(()=>ownerSettingsHoursLoaded.add(id)).finally(()=>ownerSettingsHoursPending.delete(id));
 ownerSettingsHoursPending.set(id,task);return task;
}function populateOwnerSettingsSelectors(salons){
 ['ownerAdvancedSalon','ownerPortfolioSalon','ownerHoursSalon','ownerCoverageSalon'].forEach(id=>{const el=$(id);if(!el)return;const old=el.value;el.innerHTML='';salons.forEach(s=>{const o=document.createElement('option');o.value=s.id;o.textContent=s.name;el.appendChild(o);});if(salons.some(s=>s.id===old))el.value=old;});
 if(salons.length){fillAdvancedOwnerProfile(salons[0]);fillOwnerCoverage(salons[0]);}
}
function fillAdvancedOwnerProfile(s){if(!s)return;$('ownerAdvancedSalon').value=s.id;$('ownerExperienceYears').value=s.experience_years??'';$('ownerSpecialties').value=(s.specialties||[]).join(', ');$('ownerCertificates').value=s.certificates||'';$('ownerLanguages').value=(s.languages||[]).join(', ');}
function fillOwnerCoverage(s){if(!s)return;$('ownerCoverageSalon').value=s.id;$('ownerCoverageMode').value=s.service_mode||'at_location';$('ownerCoverageAddress').value=s.service_address||s.address||'';$('ownerCoverageAreas').value=s.service_areas||'';}
function ownerListValues(v){return String(v||'').split(',').map(x=>x.trim()).filter(Boolean).slice(0,20);}
$('ownerSettingsToggle').addEventListener('click',()=>{const p=$('ownerSettingsHub');p.hidden=!p.hidden;if(!p.hidden)p.scrollIntoView({behavior:'smooth',block:'nearest'});});
$('ownerBrandSalon').addEventListener('change',()=>{const s=ownerProfilesCache.find(item=>item.id===$('ownerBrandSalon').value);if(s)fillOwnerBrandForm(s);});
['ownerBrandPrimary','ownerBrandSecondary','ownerBrandAccent','ownerBrandSurface'].forEach(id=>$(id).addEventListener('input',updateOwnerBrandPreview));
document.querySelectorAll('[data-brand-preset]').forEach(button=>button.addEventListener('click',()=>{
 const presets={ocean:['#1761b1','#102b63','#8fc5ff','#f2f7fd'],rose:['#a33b68','#55223d','#e9a9c4','#fff5f8'],earth:['#526b48','#293d2a','#c6a46a','#f7f5ed'],lilac:['#7355a5','#392b58','#c4a9ed','#f8f5ff'],dark:['#20252d','#080a0e','#c4a46a','#f2f2f0']};
 const values=presets[button.dataset.brandPreset];if(!values)return;
 ['ownerBrandPrimary','ownerBrandSecondary','ownerBrandAccent','ownerBrandSurface'].forEach((id,index)=>$(id).value=values[index]);updateOwnerBrandPreview();
}));
$('ownerBrandForm').addEventListener('submit',saveOwnerBrand);
$('ownerBrandReset').addEventListener('click',resetOwnerBrand);
$('ownerPanelPrefsForm').addEventListener('submit',async event=>{
 event.preventDefault();if(!ownerSession?.user)return;
 const button=$('ownerPanelPrefsSave');button.disabled=true;button.textContent='A guardar…';
 try{
  const prefs=readOwnerPanelForm(),metadata={...(ownerSession.user.user_metadata||{}),moz_saloes_panel:prefs};
  const {data,error}=await supabaseClient.auth.updateUser({data:metadata});if(error)throw error;
  if(data?.user)ownerSession.user=data.user;
  applyOwnerPanelPreferences(prefs);$('ownerPanelPrefsStatus').textContent='Preferências guardadas na tua conta. Serão recuperadas quando iniciares sessão noutro dispositivo.';
  ownerMessage('Preferências do painel guardadas.','success');
 }catch(error){$('ownerPanelPrefsStatus').textContent='Não foi possível guardar as preferências: '+error.message;ownerMessage('Erro ao guardar preferências: '+error.message,'error');}
 finally{button.disabled=false;button.textContent='Guardar preferências do painel';}
});
$('ownerPanelPrefsReset').addEventListener('click',async()=>{
 $('ownerPanelTheme').value='light';$('ownerPanelAccent').value='#1761b1';$('ownerPanelDensity').value='comfortable';
 ['ownerShowNotifications','ownerShowSummary','ownerShowInsights','ownerShowGrowth'].forEach(id=>$(id).checked=true);
 document.querySelectorAll('[name="ownerFavoriteShortcut"]').forEach(el=>el.checked=['agenda','clients','services'].includes(el.value));
 $('ownerPrimaryShortcut').value='agenda';
 $('ownerPanelPrefsForm').requestSubmit();
});

$('ownerSettingsHub').addEventListener('click',e=>{const b=e.target.closest('[data-settings-target]');if(!b)return;document.querySelectorAll('.owner-settings-section').forEach(x=>x.hidden=true);const target=$(b.dataset.settingsTarget);if(target){target.hidden=false;target.scrollIntoView({behavior:'smooth',block:'start'});const id=target.id==='ownerPortfolioSettings'?$('ownerPortfolioSalon').value:target.id==='ownerHoursSettings'?$('ownerHoursSalon').value:null;if(id&&target.id==='ownerPortfolioSettings')loadOwnerSettingsPhotosOnce(id).catch(err=>ownerMessage('Não foi possível carregar o portefólio: '+err.message,'error'));if(id&&target.id==='ownerHoursSettings')loadOwnerHoursOnce(id).catch(err=>ownerMessage('Não foi possível carregar os horários: '+err.message,'error'));}});
$('ownerGoServices').addEventListener('click',()=>{$('ownerSalonManager').scrollIntoView({behavior:'smooth',block:'start'});$('ownerServiceForm').scrollIntoView({behavior:'smooth',block:'center'});});
$('ownerAdvancedSalon').addEventListener('change',()=>{const s=ownerProfilesCache.find(x=>x.id===$('ownerAdvancedSalon').value);if(s)fillAdvancedOwnerProfile(s);});
$('ownerCoverageSalon').addEventListener('change',()=>{const s=ownerProfilesCache.find(x=>x.id===$('ownerCoverageSalon').value);if(s)fillOwnerCoverage(s);});
$('ownerPortfolioSalon').addEventListener('change',()=>{const id=$('ownerPortfolioSalon').value;if(!$('ownerPortfolioSettings').hidden)loadOwnerSettingsPhotosOnce(id).catch(e=>ownerMessage(e.message,'error'));});
$('ownerHoursSalon').addEventListener('change',()=>{const id=$('ownerHoursSalon').value;if(!$('ownerHoursSettings').hidden)loadOwnerHoursOnce(id).catch(e=>ownerMessage(e.message,'error'));});
$('ownerAdvancedProfileForm').addEventListener('submit',async e=>{e.preventDefault();if(!ownerSession?.user)return;const id=$('ownerAdvancedSalon').value,s=ownerProfilesCache.find(x=>x.id===id);if(!s||s.owner_id!==ownerSession.user.id){ownerMessage('Perfil não pertence à tua conta.','error');return;}const b=$('ownerAdvancedSave');b.disabled=true;try{const y=$('ownerExperienceYears').value.trim(),payload={experience_years:y===''?null:Number(y),specialties:ownerListValues($('ownerSpecialties').value),certificates:$('ownerCertificates').value.trim()||null,languages:ownerListValues($('ownerLanguages').value)};if(payload.experience_years!==null&&(!Number.isInteger(payload.experience_years)||payload.experience_years<0||payload.experience_years>80))throw new Error('Indica anos de experiência entre 0 e 80.');const {error}=await supabaseClient.from('salons').update(payload).eq('id',id).eq('owner_id',ownerSession.user.id);if(error)throw error;await loadOwnerDashboard(ownerSession);ownerMessage('Perfil profissional actualizado.','success');}catch(err){ownerMessage('Não foi possível guardar o perfil: '+err.message,'error');}finally{b.disabled=false;}});
async function removeSalonImageStorageObject(path){
 if(!path||/^https?:\/\//i.test(path))return null;
 const {error}=await supabaseClient.storage.from('salon-images').remove([path]);
 return error||null;
}
function ownerPhotoCaption(value){const match=String(value||'').match(/^\[\[MOZ_TRANSFORM_V1\|([^|]*)\|[^|]+\|(\d+)\|([^|]*)\]\]$/);if(!match)return value||'Trabalho de beleza';try{return 'MOZ TRANSFORMAÇÕES · Etapa '+match[2]+' — '+decodeURIComponent(match[3]);}catch{return 'Etapa de transformação';}}
async function loadOwnerSettingsPhotos(id){const box=$('ownerSettingsPhotoList');box.innerHTML='<span class="owner-muted">A carregar fotografias…</span>';const {data,error}=await supabaseClient.from('salon_images').select('id,image_path,caption,sort_order').eq('salon_id',id).order('sort_order',{ascending:true});if(error)throw error;const rows=data||[];box.innerHTML=rows.map((r,index)=>{const src=/^https?:\/\//i.test(r.image_path)?r.image_path:supabaseClient.storage.from('salon-images').getPublicUrl(r.image_path).data.publicUrl;return '<div class="owner-row"><div class="owner-photo-row"><img src="'+safe(src)+'" alt="Trabalho publicado" loading="lazy"><span>'+safe(ownerPhotoCaption(r.caption))+(index===0?'<br><strong class="owner-muted">Fotografia de capa</strong>':'')+'</span></div><div class="owner-photo-controls">'+(index===0?'<span class="pill owner-photo-cover">Capa actual</span>':'<button class="btn" type="button" data-settings-photo-cover="'+safe(r.id)+'">Definir como capa</button>')+'<button class="btn" type="button" data-settings-photo-delete="'+safe(r.id)+'" data-path="'+safe(r.image_path)+'" style="background:#64748b">Remover</button></div></div>';}).join('')||'<span class="owner-muted">Ainda não publicaste fotografias de trabalhos.</span>';}
$('ownerPortfolioTransformation').addEventListener('change',()=>{
 const enabled=$('ownerPortfolioTransformation').checked;
 $('ownerTransformationFields').hidden=!enabled;
 $('ownerTransformationTitle').required=enabled;
 $('ownerTransformationStages').required=enabled;
 $('ownerTransformationConsent').required=enabled;
});
let portfolioPreviewUrls=[];
function clearPortfolioPreview(){portfolioPreviewUrls.forEach(url=>URL.revokeObjectURL(url));portfolioPreviewUrls=[];$('ownerPortfolioPreview').innerHTML='';}
$('ownerPortfolioFile').addEventListener('change',()=>{
 clearPortfolioPreview();const files=[...($('ownerPortfolioFile').files||[])],status=$('ownerPortfolioStatus');
 if(files.length>8){status.textContent='Selecciona no máximo 8 fotografias de cada vez.';return;}
 const invalid=files.find(file=>!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024);
 if(invalid){status.textContent='Cada fotografia deve ser JPG, PNG ou WEBP e ter até 5 MB.';return;}
 status.textContent=files.length?files.length+' fotografia(s) prontas para publicar.':'';
 $('ownerPortfolioPreview').innerHTML=files.map(file=>{const url=URL.createObjectURL(file);portfolioPreviewUrls.push(url);return '<figure><img src="'+safe(url)+'" alt="'+safe(file.name)+'"><figcaption>'+safe(file.name)+'</figcaption></figure>';}).join('');
});
async function optimisePortfolioImage(file){
 if(!('createImageBitmap' in window))return file;
 let bitmap;try{bitmap=await createImageBitmap(file);}catch{return file;}
 try{
  const maxSide=1200,scale=Math.min(1,maxSide/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  const ctx=canvas.getContext('2d');if(!ctx)return file;ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.68));if(!blob)return file;
  return new File([blob],file.name.replace(/\.[^.]+$/,'')+'.webp',{type:'image/webp',lastModified:Date.now()});
 }finally{bitmap.close?.();}
}
$('ownerPortfolioForm').addEventListener('submit',async e=>{
 e.preventDefault();if(!ownerSession?.user)return;
 const id=$('ownerPortfolioSalon').value,s=ownerProfilesCache.find(x=>x.id===id),files=[...($('ownerPortfolioFile').files||[])],status=$('ownerPortfolioStatus');
 if(!s||s.owner_id!==ownerSession.user.id){ownerMessage('Perfil não pertence à tua conta.','error');return;}
 if(!files.length||files.length>8||files.some(file=>!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024)){status.textContent='Selecciona até 8 fotografias JPG, PNG ou WEBP, cada uma até 5 MB.';return;}
 const transform=$('ownerPortfolioTransformation').checked;
 const transformTitle=$('ownerTransformationTitle').value.trim();
 const stageCaptions=$('ownerTransformationStages').value.split(/\r?\n/).map(value=>value.trim()).filter(Boolean);
 const consent=$('ownerTransformationConsent').checked;
 if(transform&&(!transformTitle||files.length<2||stageCaptions.length!==files.length||!consent)){
  status.textContent='Para publicar uma transformação: indica o título, selecciona pelo menos 2 imagens, escreve uma legenda por imagem e confirma que tens autorização para publicar as fotografias.';return;
 }
 const b=$('ownerPortfolioSave'),caption=$('ownerPortfolioCaption').value.trim()||'Trabalho de beleza';const transformationId=transform?crypto.randomUUID():'';b.disabled=true;let uploadedCount=0;const transformationPaths=[];
 try{
  const {data:existing,error:existingError}=await supabaseClient.from('salon_images').select('sort_order').eq('salon_id',id).order('sort_order',{ascending:false}).limit(1);
  if(existingError)throw existingError;let nextOrder=Number(existing?.[0]?.sort_order??-1)+1;
  for(const [index,file] of files.entries()){
   status.textContent='A optimizar e publicar '+(index+1)+' de '+files.length+'…';
   const prepared=await optimisePortfolioImage(file);if(prepared.size>5*1024*1024)throw new Error('Uma fotografia continua acima de 5 MB depois da optimização.');
   const ext=prepared.type==='image/webp'?'webp':prepared.type==='image/png'?'png':'jpg',path=ownerSession.user.id+'/'+id+'/'+crypto.randomUUID()+'.'+ext;
   const {data:up,error:upErr}=await supabaseClient.storage.from('salon-images').upload(path,prepared,{contentType:prepared.type,cacheControl:'31536000',upsert:false});if(upErr)throw upErr;
   const imageCaption=transform
    ? '[[MOZ_TRANSFORM_V1|'+encodeURIComponent(transformTitle).replace(/\|/g,'%7C')+'|'+transformationId+'|'+(index+1)+'|'+encodeURIComponent(stageCaptions[index]).replace(/\|/g,'%7C')+']]'
    : caption;
   const {error}=await supabaseClient.from('salon_images').insert({salon_id:id,image_path:up.path,caption:imageCaption,sort_order:nextOrder++});
   if(error){await supabaseClient.storage.from('salon-images').remove([up.path]);throw error;}
   if(transform)transformationPaths.push(up.path);
   uploadedCount++;
  }
  $('ownerPortfolioForm').reset();$('ownerPortfolioSalon').value=id;$('ownerPortfolioTransformation').dispatchEvent(new Event('change'));clearPortfolioPreview();await loadOwnerSettingsPhotos(id);await init(true);
  status.textContent=transform?'Sequência de transformação publicada com '+uploadedCount+' etapas.':'Fotografias publicadas. A primeira fotografia do portefólio continua a ser a capa.';
  ownerMessage(transform?'Transformação publicada no perfil.':'Fotografias publicadas no portefólio.','success');
 }catch(err){
  if(transform&&transformationPaths.length){
   for(const path of transformationPaths){
    await supabaseClient.from('salon_images').delete().eq('salon_id',id).eq('image_path',path).then(()=>{}).catch(()=>{});
   }
   await supabaseClient.storage.from('salon-images').remove(transformationPaths).catch(()=>{});
   status.textContent='A sequência não foi concluída. As etapas parciais foram limpas; tenta novamente.';
  }else status.textContent=uploadedCount+' fotografia(s) publicadas antes de ocorrer um erro.';
  ownerMessage('Não foi possível concluir o envio: '+err.message,'error');if(uploadedCount)await loadOwnerSettingsPhotos(id).catch(()=>{});
 }
 finally{b.disabled=false;}
});
$('ownerSettingsPhotoList').addEventListener('click',async e=>{
  const cover=e.target.closest('[data-settings-photo-cover]');
  const remove=e.target.closest('[data-settings-photo-delete]');
  if(!cover&&!remove)return;
  if(!ownerSession?.user)return;
  const id=$('ownerPortfolioSalon').value;
  try{
   const {data:owned,error:ownedError}=await supabaseClient.from('salons').select('id').eq('id',id).eq('owner_id',ownerSession.user.id).maybeSingle();
   if(ownedError)throw ownedError;
   if(!owned)throw new Error('Sem permissão para este perfil.');
   if(cover){
    const {data:images,error}=await supabaseClient.from('salon_images').select('id,sort_order').eq('salon_id',id).order('sort_order',{ascending:true});
    if(error)throw error;
    const minimum=Math.min(...(images||[]).map(x=>Number(x.sort_order)||0));
    const {data:updated,error:updateError}=await supabaseClient.from('salon_images').update({sort_order:minimum-1}).eq('id',cover.dataset.settingsPhotoCover).eq('salon_id',id).select('id').maybeSingle();
    if(updateError)throw updateError;
    if(!updated)throw new Error('Não foi possível confirmar a alteração da capa.');
    await loadOwnerSettingsPhotos(id);await init(true);ownerMessage('Fotografia de capa actualizada.','success');
    return;
   }
   if(!confirm('Remover esta fotografia do portefólio?'))return;
   const {error}=await supabaseClient.from('salon_images').delete().eq('id',remove.dataset.settingsPhotoDelete).eq('salon_id',id);
   if(error)throw error;
   const storageError=await removeSalonImageStorageObject(remove.dataset.path);
   await loadOwnerSettingsPhotos(id);await init(true);
   ownerMessage(storageError?'Fotografia removida do perfil, mas o ficheiro não pôde ser eliminado do armazenamento: '+storageError.message:'Fotografia removida.','success');
  }catch(err){ownerMessage('Não foi possível actualizar a fotografia: '+err.message,'error');}
 });
 const ownerWeekdays=['Domingo','Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado'];
async function loadOwnerHours(id){const box=$('ownerHoursList');box.innerHTML='<span class="owner-muted">A carregar horários…</span>';const {data,error}=await supabaseClient.from('salon_hours').select('id,weekday,opens_at,closes_at,closed').eq('salon_id',id).order('weekday');if(error)throw error;box.innerHTML=(data||[]).map(h=>'<div class="owner-row"><div><strong>'+ownerWeekdays[h.weekday]+'</strong><div class="owner-muted">'+(h.closed?'Folga':String(h.opens_at).slice(0,5)+' — '+String(h.closes_at).slice(0,5))+'</div></div><button class="btn" type="button" data-hours-edit="'+h.weekday+'">Editar</button></div>').join('')||'<span class="owner-muted">Ainda não definiste horários.</span>';}
$('ownerHoursList').addEventListener('click',async e=>{const b=e.target.closest('[data-hours-edit]');if(!b)return;$('ownerHoursWeekday').value=b.dataset.hoursEdit;const {data}=await supabaseClient.from('salon_hours').select('opens_at,closes_at,closed').eq('salon_id',$('ownerHoursSalon').value).eq('weekday',Number(b.dataset.hoursEdit)).maybeSingle();if(data){$('ownerHoursOpen').value=String(data.opens_at||'08:00').slice(0,5);$('ownerHoursClose').value=String(data.closes_at||'17:00').slice(0,5);$('ownerHoursClosed').checked=!!data.closed;}});
$('ownerHoursForm').addEventListener('submit',async e=>{e.preventDefault();if(!ownerSession?.user)return;const id=$('ownerHoursSalon').value,weekday=Number($('ownerHoursWeekday').value),s=ownerProfilesCache.find(x=>x.id===id);if(!s||s.owner_id!==ownerSession.user.id){ownerMessage('Perfil não pertence à tua conta.','error');return;}const closed=$('ownerHoursClosed').checked,opens=$('ownerHoursOpen').value,closes=$('ownerHoursClose').value;if(!closed&&(!opens||!closes||opens>=closes)){ownerMessage('A hora de encerramento deve ser posterior à abertura.','error');return;}const b=$('ownerHoursSave');b.disabled=true;try{const {error}=await supabaseClient.from('salon_hours').upsert({salon_id:id,weekday,opens_at:closed?'00:00':opens,closes_at:closed?'00:00':closes,closed},{onConflict:'salon_id,weekday'});if(error)throw error;await loadOwnerHours(id);ownerMessage('Horário guardado.','success');}catch(err){ownerMessage('Não foi possível guardar o horário: '+err.message,'error');}finally{b.disabled=false;}});
$('ownerCoverageForm').addEventListener('submit',async e=>{e.preventDefault();if(!ownerSession?.user)return;const id=$('ownerCoverageSalon').value,s=ownerProfilesCache.find(x=>x.id===id);if(!s||s.owner_id!==ownerSession.user.id){ownerMessage('Perfil não pertence à tua conta.','error');return;}const b=$('ownerCoverageSave');b.disabled=true;try{const payload={service_mode:$('ownerCoverageMode').value,service_address:$('ownerCoverageAddress').value.trim()||null,service_areas:$('ownerCoverageAreas').value.trim()||null};if(payload.service_mode==='home')Object.assign(payload,{latitude:null,longitude:null});const {error}=await supabaseClient.from('salons').update(payload).eq('id',id).eq('owner_id',ownerSession.user.id);if(error)throw error;await loadOwnerDashboard(ownerSession);$('ownerCoverageSettings').hidden=false;ownerMessage('Área de atendimento actualizada.','success');}catch(err){ownerMessage('Não foi possível guardar a área: '+err.message,'error');}finally{b.disabled=false;}});
async function loadOwnerProfilePhotos(salonId){
 const box=$('ownerProfilePhotoList');box.innerHTML='<span class="owner-muted">A carregar fotografias…</span>';
 const {data,error}=await supabaseClient.from('salon_images').select('id,image_path,caption').eq('salon_id',salonId).order('sort_order');
 if(error)throw error;
 box.innerHTML=(data||[]).map(row=>{const src=/^https?:\/\//i.test(row.image_path)?row.image_path:supabaseClient.storage.from('salon-images').getPublicUrl(row.image_path).data.publicUrl;return '<div class="owner-photo-row"><img src="'+safe(src)+'" alt="Fotografia do perfil"><span class="owner-muted">'+safe(ownerPhotoCaption(row.caption)||'Fotografia')+'</span><button class="btn" type="button" data-owner-photo-delete="'+safe(row.id)+'" data-owner-photo-path="'+safe(row.image_path)+'" style="background:#64748b">Remover</button></div>';}).join('')||'<span class="owner-muted">Ainda não há fotografias.</span>';
}
$('ownerProfileSalon').addEventListener('change',()=>{const s=ownerProfilesCache.find(x=>x.id===$('ownerProfileSalon').value);if(s)fillOwnerProfileForm(s);});
$('ownerProfileForm').addEventListener('submit',async event=>{
 event.preventDefault();if(!ownerSession?.user)return;
 const id=$('ownerProfileSalon').value,s=ownerProfilesCache.find(x=>x.id===id);
 if(!s||s.owner_id!==ownerSession.user.id){ownerMessage('Perfil não pertence à tua conta.','error');return;}
 const button=$('ownerProfileSave');button.disabled=true;button.textContent='A guardar…';let profileSaved=false;
 try{
  const photos=[...($('ownerProfilePhotos').files||[])];
  if(photos.length>8)throw new Error('Podes adicionar no máximo 8 fotografias de cada vez.');
  if(photos.some(file=>!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024))throw new Error('Cada fotografia deve ser JPG, PNG ou WEBP e ter até 5 MB.');
  const preparedPhotos=[];
  for(const file of photos){const prepared=await optimisePortfolioImage(file);if(!['image/jpeg','image/png','image/webp'].includes(prepared.type)||prepared.size>5*1024*1024)throw new Error('Uma fotografia continua acima de 5 MB depois da optimização.');preparedPhotos.push(prepared);}
  const payload={name:$('ownerProfileName').value.trim(),phone:$('ownerProfilePhone').value.trim()||null,whatsapp:$('ownerProfileWhatsapp').value.trim()||null,email:$('ownerProfileEmail').value.trim()||null,province:$('ownerProfileProvince').value.trim(),district:$('ownerProfileDistrict').value.trim(),city:$('ownerProfileCity').value.trim()||null,neighborhood:$('ownerProfileNeighborhood').value.trim()||null,address:$('ownerProfileAddress').value.trim()||null,description:$('ownerProfileDescription').value.trim()||null};
  const privateHome=s.provider_type==='independent'&&$('ownerProfileMode').value==='home';const latRaw=privateHome?'':$('ownerLatitude').value.trim(),lonRaw=privateHome?'':$('ownerLongitude').value.trim();if(Boolean(latRaw)!==Boolean(lonRaw))throw new Error('Selecciona latitude e longitude no mapa, ou remove o ponto.');const lat=latRaw===''?null:Number(latRaw),lon=lonRaw===''?null:Number(lonRaw);if((lat!==null&&(!Number.isFinite(lat)||lat < -90||lat>90))||(lon!==null&&(!Number.isFinite(lon)||lon < -180||lon>180)))throw new Error('As coordenadas do mapa são inválidas.');Object.assign(payload,{latitude:lat,longitude:lon});
  const socialInputs=['ownerProfileFacebook','ownerProfileInstagram','ownerProfileTiktok','ownerProfileYoutube'].map(id=>$(id).value.trim());
  if(socialInputs.some(Boolean)&&!salonSocialSchemaAvailable)throw new Error('A ligação das redes sociais ainda está a ser activada. Podes guardar os restantes dados sem preencher estes campos.');
  if(salonSocialSchemaAvailable)Object.assign(payload,{facebook_url:validatedSalonSocialUrl($('ownerProfileFacebook').value,['facebook.com','fb.com'],'Facebook'),instagram_url:validatedSalonSocialUrl($('ownerProfileInstagram').value,['instagram.com'],'Instagram'),tiktok_url:validatedSalonSocialUrl($('ownerProfileTiktok').value,['tiktok.com'],'TikTok'),youtube_url:validatedSalonSocialUrl($('ownerProfileYoutube').value,['youtube.com','youtu.be'],'YouTube')});
  if(s.provider_type==='independent')Object.assign(payload,{service_mode:$('ownerProfileMode').value,service_address:$('ownerProfileServiceAddress').value.trim()||null,service_areas:$('ownerProfileServiceAreas').value.trim()||null});
  if(!payload.name||!payload.province||!payload.district)throw new Error('Preenche o nome, a província e o distrito.');
  const {error}=await supabaseClient.from('salons').update(payload).eq('id',id).eq('owner_id',ownerSession.user.id);if(error)throw error;profileSaved=true;
  const uploadedPaths=[],insertedImageIds=[];
  try{
   for(const [index,file] of preparedPhotos.entries()){
    const ext=file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg',path=ownerSession.user.id+'/'+id+'/'+crypto.randomUUID()+'.'+ext;
    const {data:uploaded,error:uploadError}=await supabaseClient.storage.from('salon-images').upload(path,file,{contentType:file.type,cacheControl:'31536000',upsert:false});if(uploadError)throw uploadError;
    uploadedPaths.push(uploaded.path);
    const {data:image,error:imageError}=await supabaseClient.from('salon_images').insert({salon_id:id,image_path:uploaded.path,caption:'Fotografia do salão ou dos serviços',sort_order:Math.floor(Date.now()/1000)+index}).select('id').single();
    if(imageError)throw imageError;insertedImageIds.push(image.id);
   }
  }catch(uploadError){
   if(insertedImageIds.length){const cleanup=await supabaseClient.from('salon_images').delete().in('id',insertedImageIds);if(cleanup.error)console.warn('Não foi possível reverter todos os registos de fotografias:',cleanup.error);}
   if(uploadedPaths.length){const cleanup=await supabaseClient.storage.from('salon-images').remove(uploadedPaths);if(cleanup.error)console.warn('Não foi possível remover todos os ficheiros de fotografias:',cleanup.error);}
   throw uploadError;
  }
  $('ownerProfilePhotos').value='';await loadOwnerDashboard(ownerSession);ownerMessage('Dados e fotografias actualizados com sucesso.','success');
 }catch(error){ownerMessage((profileSaved?'Perfil actualizado, mas não foi possível concluir o envio das fotografias: ':'Não foi possível guardar as alterações: ')+(error.message||'erro desconhecido'),'error');}
 finally{button.disabled=false;button.textContent='Guardar alterações';}
});
$('ownerProfilePhotoList').addEventListener('click',async event=>{
 const b=event.target.closest('[data-owner-photo-delete]');if(!b||!ownerSession?.user)return;if(!confirm('Queres remover esta fotografia?'))return;
 try{
  const {data:owned,error:ownedError}=await supabaseClient.from('salons').select('id').eq('owner_id',ownerSession.user.id).eq('id',$('ownerProfileSalon').value).maybeSingle();if(ownedError)throw ownedError;if(!owned)throw new Error('Sem permissão para este perfil.');
  const {error}=await supabaseClient.from('salon_images').delete().eq('id',b.dataset.ownerPhotoDelete).eq('salon_id',owned.id);if(error)throw error;
  const storageError=await removeSalonImageStorageObject(b.dataset.ownerPhotoPath);await loadOwnerProfilePhotos(owned.id);ownerMessage(storageError?'Fotografia removida do perfil, mas o ficheiro não pôde ser eliminado do armazenamento: '+storageError.message:'Fotografia removida.','success');
 }catch(error){ownerMessage('Não foi possível remover a fotografia: '+error.message,'error');}
});
function refreshOwnerNotificationPermissionState(){
 const button=$('ownerEnableNotifications'),state=$('ownerNotificationState');if(!button||!state)return;
 if(!('Notification' in window)){button.disabled=true;state.textContent='Este navegador não suporta notificações do sistema. Consulta os avisos dentro do painel.';return;}
 const permission=Notification.permission;const installed=window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;const english=document.documentElement.lang==='en';button.textContent=permission==='granted'?(english?'Notifications enabled ✓':'Notificações activadas ✓'):(english?(installed?'Enable app notifications':'Enable notifications on this device'):(installed?'Activar notificações da app':'Activar notificações neste dispositivo'));
 state.textContent=permission==='granted'?(english?'System alerts are allowed on this device.':'Avisos do sistema autorizados neste dispositivo.'):(english?(installed?'Notifications are ready. Tap the button and allow them on your device.':'Allow notifications to receive new appointment alerts.'):(installed?'As notificações estão prontas. Toca no botão e autoriza o dispositivo.':'Autoriza as notificações para receber alertas de novas marcações.'));
}
$('ownerEnableNotifications').addEventListener('click',async()=>{
 if(!('Notification' in window)){$('ownerNotificationState').textContent='Este navegador não suporta notificações do sistema.';return;}
 try{const permission=await Notification.requestPermission();refreshOwnerNotificationPermissionState();if(permission==='granted'){if(window.MOZPushNotifications)await window.MOZPushNotifications.enable();else $('ownerNotificationState').textContent='Permissão concedida. A preparar a ligação de notificações…';}else $('ownerNotificationState').textContent=document.documentElement.lang==='en'?'Permission not granted. You can still check dashboard notices and enable notifications later.':'Permissão não concedida. Podes continuar a consultar os avisos dentro do painel e activar mais tarde.';}catch(error){$('ownerNotificationState').textContent='Não foi possível activar notificações neste dispositivo: '+(error.message||'erro desconhecido');}
});
$('ownerOpenNotifications').addEventListener('click',()=>{
 $('ownerAppointmentsCard').scrollIntoView({behavior:'smooth',block:'start'});
 $('ownerAppointmentsCard').classList.add('owner-notification-focus');
 setTimeout(()=>{$('ownerAppointmentsCard').classList.remove('owner-notification-focus');},1600);
});

let ownerServiceCountsBySalon={};
function ownerServiceSlotElements(){return [...document.querySelectorAll('#ownerServiceSlots [data-service-slot]')];}
function updateOwnerServiceCapacity(){
 const id=$('ownerServiceSalon').value,count=ownerServiceCountsBySalon[id]||0,slots=ownerServiceSlotElements();
 $('ownerServiceCapacity').innerHTML='<div><strong>Serviços publicados</strong><div class="owner-muted">Catálogo sem limite artificial. Podes acrescentar novos serviços quando precisares.</div></div><strong>'+count+'</strong>';
 let visible=Math.max(1,slots.filter(x=>!x.hidden).length);slots.forEach((slot,index)=>{slot.hidden=index>=visible;});
 $('ownerAddServiceSlot').disabled=!id;$('ownerAddServiceSlot').textContent='＋ Adicionar outro serviço';$('ownerServiceSubmit').disabled=!id;
}
function categoryAttributeDefinitions(category){
 const name=String(category||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 if(/tranc|cabel|hair|extens/.test(name))return [['style','Estilo ou modelo'],['length','Comprimento'],['technique','Técnica de aplicação'],['extension','Tipo de extensão ou material']];
 if(/manicure|pedicure|unha|nail/.test(name))return [['nail_type','Tipo de serviço/unha'],['length','Comprimento'],['finish','Acabamento ou formato'],['nail_art','Decoração ou nail art']];
 if(/maquilh|make.?up/.test(name))return [['event','Ocasião ou evento'],['style','Estilo de maquilhagem'],['coverage','Cobertura/acabamento'],['lashes','Pestanas incluídas']];
 if(/barber|barbear|corte/.test(name))return [['cut_style','Estilo de corte'],['fade','Degradê/fade'],['beard','Barba incluída']];
 if(/depil|wax/.test(name))return [['area','Zona do corpo'],['method','Método utilizado'],['skin_notes','Cuidados para pele sensível']];
 if(/massag/.test(name))return [['massage_type','Tipo de massagem'],['body_area','Zona do corpo'],['pressure','Intensidade da pressão']];
 if(/facial|pele|limpeza|tratamento/.test(name))return [['treatment','Tipo de tratamento'],['skin_type','Tipo de pele'],['products','Produtos utilizados']];
 return [['style','Estilo ou variante'],['size','Tamanho ou comprimento'],['finish','Acabamento'],['other','Outra especificação relevante']];
}
function renderOwnerServiceCategoryFields(slot,previous={}){
 const select=slot.querySelector('.owner-service-category'),container=slot.querySelector('.owner-service-category-fields');
 if(!select||!container)return;
 const category=select.selectedOptions[0]?.textContent||'';
 const definitions=categoryAttributeDefinitions(category).filter(([key])=>key!=='other'||category);
 container.replaceChildren();
 if(!select.value||!definitions.length)return;
 const heading=document.createElement('strong');heading.className='owner-muted';heading.textContent='Campos específicos: '+category;container.append(heading);
 definitions.forEach(([key,label])=>{
  const wrapper=document.createElement('label');wrapper.className='owner-category-attribute';
  const caption=document.createElement('span');caption.textContent=label;
  const input=document.createElement('input');input.type='text';input.maxLength=160;input.dataset.categoryAttribute=key;input.value=String(previous[key]||'');input.placeholder=label;
  wrapper.append(caption,input);container.append(wrapper);
 });
}
function populateServiceSlotCategories(){
 const source=[...$('ownerServiceCategory').options].map(o=>({value:o.value,label:o.textContent}));
 document.querySelectorAll('.owner-service-category').forEach(select=>{const current=select.value;select.innerHTML='';source.forEach(item=>{const o=document.createElement('option');o.value=item.value;o.textContent=item.label;select.appendChild(o);});select.value=current;});
}
$('ownerServiceSalon').addEventListener('change',updateOwnerServiceCapacity);
$('ownerServiceSlots').addEventListener('change',event=>{
 if(!event.target.matches('.owner-service-category'))return;
 const slot=event.target.closest('[data-service-slot]'),container=slot?.querySelector('.owner-service-category-fields');
 const previous=Object.fromEntries([...(container?.querySelectorAll('[data-category-attribute]')||[])].map(input=>[input.dataset.categoryAttribute,input.value]));
 if(slot)renderOwnerServiceCategoryFields(slot,previous);
});
$('ownerAddServiceSlot').addEventListener('click',()=>{let slots=ownerServiceSlotElements(),next=slots.find(x=>x.hidden);if(!next){next=slots[0].cloneNode(true);next.dataset.serviceSlot=String(slots.length);next.querySelector('.owner-service-slot-title').textContent='Serviço '+(slots.length+1);next.querySelector('.owner-service-name').value='';next.querySelector('.owner-service-price').value='';next.querySelector('.owner-service-category').value='';next.querySelector('.owner-service-duration').value='';next.querySelector('.owner-service-price-type').value='fixed';['.owner-service-details','.owner-service-included','.owner-service-technique','.owner-service-materials','.owner-service-preparation','.owner-service-aftercare','.owner-service-category-details'].forEach(selector=>{const field=next.querySelector(selector);if(field)field.value='';});next.querySelector('.owner-service-category-fields').replaceChildren();$('ownerServiceSlots').appendChild(next);}next.hidden=false;next.querySelector('.owner-service-name').focus();updateOwnerServiceCapacity();});
async function refreshOwnerServiceList(){
 if(!ownerSession?.user||$('ownerSection').hidden)return;
 const {data:salons,error:salonError}=await supabaseClient.from('salons').select('id,name').eq('owner_id',ownerSession.user.id);if(salonError)throw salonError;
 const ids=(salons||[]).map(s=>s.id);if(!ids.length){$('ownerServiceList').innerHTML='';ownerServiceCountsBySalon={};updateOwnerServiceCapacity();return;}
 const {data:services,error}=await supabaseClient.from('services').select('id,salon_id,name,price_mzn,price_type,duration_minutes,procedure_details,active').in('salon_id',ids).order('name');if(error)throw error;
 ownerServiceCountsBySalon={};(services||[]).forEach(s=>{ownerServiceCountsBySalon[s.salon_id]=(ownerServiceCountsBySalon[s.salon_id]||0)+1;});
 const names=new Map((salons||[]).map(s=>[s.id,s.name]));
 $('ownerServiceList').innerHTML=(services||[]).map(s=>'<div class="owner-row"><div><strong>'+safe(s.name)+'</strong><div class="owner-muted">'+safe(names.get(s.salon_id)||'')+' · '+safe(s.price_mzn===null?'Preço sob consulta':(s.price_type==='from'?'Desde ':'')+Number(s.price_mzn).toLocaleString('pt-MZ')+' MT')+' · '+(s.duration_minutes?formatServiceDuration(s.duration_minutes)+' · ':'')+safe(procedureDetailsSummary(s.procedure_details)||'Sem descrição adicional')+' · '+(s.active?'Publicado':'Inactivo')+'</div></div><div class="owner-actions"><button class="btn" type="button" data-owner-service-edit="'+safe(s.id)+'">Editar</button><button class="btn" type="button" data-owner-service-delete="'+safe(s.id)+'" style="background:#64748b">Remover</button></div></div>').join('')||'<span class="owner-muted">Ainda não adicionaste serviços.</span>';
 updateOwnerServiceCapacity();updateOwnerGrowthKit();
}
$('ownerServiceForm').addEventListener('submit',async event=>{
 event.preventDefault();if(!ownerSession?.user)return;
 const salonId=$('ownerServiceSalon').value,slots=ownerServiceSlotElements(),entries=slots.filter(x=>!x.hidden).map(slot=>({name:slot.querySelector('.owner-service-name').value.trim(),category_id:slot.querySelector('.owner-service-category').value||null,raw:slot.querySelector('.owner-service-price').value.trim(),duration:slot.querySelector('.owner-service-duration').value.trim(),price_type:slot.querySelector('.owner-service-price-type').value,details:slot.querySelector('.owner-service-details').value.trim(),included:slot.querySelector('.owner-service-included').value.trim(),technique:slot.querySelector('.owner-service-technique').value.trim(),materials:slot.querySelector('.owner-service-materials').value.trim(),preparation:slot.querySelector('.owner-service-preparation').value.trim(),aftercare:slot.querySelector('.owner-service-aftercare').value.trim(),category_details:slot.querySelector('.owner-service-category-details').value.trim(),category_attributes:Object.fromEntries([...slot.querySelectorAll('[data-category-attribute]')].map(input=>[input.dataset.categoryAttribute,input.value.trim()]).filter(([,value])=>value))})).filter(x=>x.name);
 if(!salonId||!entries.length){ownerMessage('Preenche pelo menos um serviço.','error');return;}
 if(entries.some(x=>(x.raw!==''&&(!Number.isFinite(Number(x.raw))||Number(x.raw)<0))||(x.duration!==''&&(!Number.isInteger(Number(x.duration))||Number(x.duration)<5||Number(x.duration)>1440)))){ownerMessage('Indica preços válidos e durações entre 5 e 1440 minutos.','error');return;}
 const button=$('ownerServiceSubmit');button.disabled=true;button.textContent='A publicar…';
 try{
  const {data:owned,error:ownedError}=await supabaseClient.from('salons').select('id').eq('id',salonId).eq('owner_id',ownerSession.user.id).maybeSingle();if(ownedError)throw ownedError;if(!owned)throw new Error('Este perfil não pertence à tua conta.');
  const {error}=await supabaseClient.from('services').insert(entries.map(x=>({salon_id:salonId,name:x.name,category_id:x.category_id,price_mzn:x.raw===''?null:Number(x.raw),price_type:x.price_type,duration_minutes:x.duration===''?null:Number(x.duration),procedure_details:Object.fromEntries(Object.entries({description:x.details,included:x.included,technique:x.technique,materials:x.materials,preparation:x.preparation,aftercare:x.aftercare,category_details:x.category_details,category_attributes:x.category_attributes}).filter(([,value])=>typeof value==='string'?Boolean(value):Boolean(value&&Object.keys(value).length))),active:true})));if(error)throw error;
  slots.forEach((slot,index)=>{slot.querySelector('.owner-service-name').value='';slot.querySelector('.owner-service-price').value='';slot.querySelector('.owner-service-category').value='';slot.querySelector('.owner-service-duration').value='';slot.querySelector('.owner-service-price-type').value='fixed';slot.querySelector('.owner-service-details').value='';slot.hidden=index!==0;});
  await refreshOwnerServiceList();ownerMessage(entries.length===1?'Serviço publicado com sucesso.':'Foram publicados '+entries.length+' serviços com sucesso.','success');
 }catch(error){ownerMessage('Não foi possível publicar os serviços: '+(error.message||'erro desconhecido'),'error');}
 finally{button.disabled=false;button.textContent='Publicar serviços';updateOwnerServiceCapacity();}
});
$('ownerServiceList').addEventListener('click',async event=>{
 const edit=event.target.closest('[data-owner-service-edit]'),remove=event.target.closest('[data-owner-service-delete]');
 if((!edit&&!remove)||!ownerSession?.user)return;
 try{
  const {data:owned,error:ownedError}=await supabaseClient.from('salons').select('id').eq('owner_id',ownerSession.user.id);
  if(ownedError)throw ownedError;
  const ids=(owned||[]).map(s=>s.id);
  if(edit){
   const {data:service,error}=await supabaseClient.from('services').select('id,salon_id,category_id,name,price_mzn,price_type,duration_minutes,procedure_details').eq('id',edit.dataset.ownerServiceEdit).in('salon_id',ids).maybeSingle();
   if(error)throw error;if(!service)throw new Error('Serviço não encontrado.');
   const name=prompt('Nome do serviço:',service.name);if(name===null)return;
   const raw=prompt('Preço em MT (deixa vazio para sob consulta):',String(service.price_mzn??''));if(raw===null)return;
   const price=raw.trim()===''?null:Number(raw);if(!name.trim()||(price!==null&&(!Number.isFinite(price)||price<0)))throw new Error('Indica um nome e um preço válidos, ou deixa vazio para sob consulta.');
   const durationRaw=prompt('Duração em minutos (opcional):',String(service.duration_minutes??''));if(durationRaw===null)return;const duration=durationRaw.trim()===''?null:Number(durationRaw);if(duration!==null&&(!Number.isInteger(duration)||duration<5||duration>1440))throw new Error('A duração deve estar entre 5 e 1440 minutos.');const priceType=prompt('Tipo de preço: fixed, from ou variable',service.price_type||'fixed');if(priceType===null)return;if(!['fixed','from','variable'].includes(priceType))throw new Error('Tipo de preço inválido.');const details={...(service.procedure_details||{})};
   const editableDetails=[['description','Descrição geral do procedimento'],['included','O que está incluído'],['technique','Técnica ou método utilizado'],['materials','Materiais e produtos'],['preparation','Preparação antes do atendimento'],['aftercare','Cuidados posteriores'],['category_details','Detalhes adicionais da categoria']];
   for(const [key,label] of editableDetails){const value=prompt(label+':',String(details[key]||''));if(value===null)return;details[key]=value.trim();}
   const categoryName=state.categories.find(category=>category.id===service.category_id)?.name||'';
   const attributes={...(details.category_attributes||{})};
   for(const [key,label] of categoryAttributeDefinitions(categoryName)){const value=prompt('Especificação — '+label+':',String(attributes[key]||''));if(value===null)return;attributes[key]=value.trim();}
   details.category_attributes=Object.fromEntries(Object.entries(attributes).filter(([,value])=>String(value||'').trim()));
   const cleanDetails=Object.fromEntries(Object.entries(details).filter(([,value])=>typeof value==='string'?Boolean(value):Boolean(value&&Object.keys(value).length)));
   const {error:updateError}=await supabaseClient.from('services').update({name:name.trim(),price_mzn:price,price_type:priceType,duration_minutes:duration,procedure_details:cleanDetails}).eq('id',service.id).in('salon_id',ids);
   if(updateError)throw updateError;await refreshOwnerServiceList();ownerMessage('Serviço actualizado.','success');return;
  }
  if(!confirm('Queres remover este serviço do teu salão?'))return;
  const {error}=await supabaseClient.from('services').delete().eq('id',remove.dataset.ownerServiceDelete).in('salon_id',ids);
  if(error)throw error;await refreshOwnerServiceList();ownerMessage('Serviço removido.','success');
 }catch(error){ownerMessage('Não foi possível actualizar o serviço: '+(error.message||'erro desconhecido'),'error');}
});


let ownerPromotionRows=[];
function localDateTime(value){if(!value)return '';const d=new Date(value);if(Number.isNaN(d.getTime()))return '';const offset=d.getTimezoneOffset()*60000;return new Date(d.getTime()-offset).toISOString().slice(0,16);}
function promotionDateLabel(value){return value?new Date(value).toLocaleString('pt-MZ',{dateStyle:'medium',timeStyle:'short'}):'—';}
function promotionState(p){const now=Date.now(),start=new Date(p.starts_at).getTime(),end=new Date(p.ends_at).getTime();if(!p.active)return 'Pausada';if(p.max_redemptions&&Number(p.redemption_count)>=Number(p.max_redemptions))return 'Esgotada';if(now<start)return 'Agendada';if(now>=end)return 'Terminada';return 'Em curso';}
async function refreshOwnerPromotionServices(){
 const salonId=$('ownerPromotionSalon')?.value,select=$('ownerPromotionService');if(!select)return;
 select.innerHTML='<option value="">Todos os serviços / oferta geral</option>';if(!salonId)return;
 const {data,error}=await supabaseClient.from('services').select('id,name').eq('salon_id',salonId).eq('active',true).order('name');
 if(error)throw error;(data||[]).forEach(x=>{const o=document.createElement('option');o.value=x.id;o.textContent=x.name;select.appendChild(o);});
}
async function loadOwnerPromotions(salonIds){
 const root=$('ownerPromotionList');if(!root||!ownerSession?.user)return;
 if(!salonIds?.length){ownerPromotionRows=[];root.textContent='Regista primeiro um salão ou perfil profissional.';return;}
 const {data,error}=await supabaseClient.from('promotions').select('id,salon_id,service_id,owner_id,name,description,promo_text,promo_code,discount_type,discount_value,starts_at,ends_at,active,funded_by,terms,max_redemptions,redemption_count,created_at,updated_at').eq('owner_id',ownerSession.user.id).order('created_at',{ascending:false}).limit(50);
 if(error){root.textContent='A gestão de promoções aguarda a activação técnica da nova funcionalidade. Os restantes recursos da tua conta continuam disponíveis.';$('ownerPromotionStatus').textContent='A tabela actual ainda não tem os campos de gestão por proprietário. A campanha só poderá ser publicada depois da migração de segurança.';return;}
 ownerPromotionRows=data||[];
 const ids=ownerPromotionRows.map(x=>x.id),metrics=new Map(),recent=new Map();
 if(ids.length){
  const events=await supabaseClient.from('promotion_events').select('promotion_id,event_type,created_at').in('promotion_id',ids).order('created_at',{ascending:false}).limit(1000);
  if(!events.error)(events.data||[]).forEach(e=>{const m=metrics.get(e.promotion_id)||{view:0,interest:0,whatsapp:0,booking:0};m[e.event_type]=(m[e.event_type]||0)+1;metrics.set(e.promotion_id,m);if(!recent.has(e.promotion_id))recent.set(e.promotion_id,[]);if(recent.get(e.promotion_id).length<5)recent.get(e.promotion_id).push(e);});
 }
 $('ownerPromotionCount').textContent=ownerPromotionRows.length+' campanha(s)';
 root.innerHTML=ownerPromotionRows.length?ownerPromotionRows.map(p=>{
  const salon=ownerProfilesCache.find(x=>x.id===p.salon_id),m=metrics.get(p.id)||{view:0,interest:0,whatsapp:0,booking:0},status=promotionState(p);
  const discount=p.discount_type==='percentage'?Number(p.discount_value)+'% de desconto':Number(p.discount_value).toLocaleString('pt-MZ')+' MT preço especial';
  const events=(recent.get(p.id)||[]).map(e=>'<li>'+safe(({view:'Visualização',interest:'Interesse',whatsapp:'Abriu WhatsApp',booking:'Iniciou marcação',redemption:'Utilização confirmada'}[e.event_type]||e.event_type))+' · '+safe(promotionDateLabel(e.created_at))+'</li>').join('');
  return '<article class="owner-promo-item"><div class="owner-promo-top"><div><span class="pill">'+safe(status)+'</span><h4>'+safe(p.name)+'</h4><p class="owner-muted">'+safe(salon?.name||'Perfil')+' · '+safe(discount)+'</p></div><span class="owner-promo-code">'+(p.promo_code?'Código '+safe(p.promo_code):'Oferta directa')+'</span></div><p>'+safe(p.promo_text||p.description||'')+'</p><div class="owner-promo-dates"><span>Início: '+safe(promotionDateLabel(p.starts_at))+'</span><span>Fim: '+safe(promotionDateLabel(p.ends_at))+'</span></div><div class="owner-promo-metrics"><span>👁 '+m.view+' visualizações</span><span>♡ '+m.interest+' códigos copiados / interesses</span><span>↗ '+m.whatsapp+' WhatsApp</span><span>▣ '+m.booking+' marcações iniciadas</span><span>✓ '+Number(p.redemption_count||0)+' utilizações confirmadas</span></div><div class="owner-promo-actions">'+(status==='Em curso'&&salon?.status==='active'?'<button type="button" data-promo-share="'+safe(p.id)+'">Partilhar campanha</button>':'')+'<button type="button" data-promo-redeem="'+safe(p.id)+'">Registar utilização</button><button type="button" data-promo-edit="'+safe(p.id)+'">Editar</button><button type="button" data-promo-toggle="'+safe(p.id)+'" data-active="'+String(!p.active)+'">'+(p.active?'Pausar':'Activar')+'</button><button type="button" data-promo-delete="'+safe(p.id)+'">Apagar</button></div>'+(events?'<details class="owner-promo-history"><summary>Movimentações recentes</summary><ul>'+events+'</ul></details>':'<p class="owner-muted">Ainda sem interacções registadas.</p>')+'</article>';
 }).join(''):'<div class="owner-muted">Ainda não criaste promoções. Publica a tua primeira campanha acima.</div>';
}
function resetOwnerPromotionForm(){
 $('ownerPromotionForm').reset();$('ownerPromotionId').value='';$('ownerPromotionValue').value='0';$('ownerPromotionCancel').hidden=true;$('ownerPromotionSave').textContent='Publicar promoção';refreshOwnerPromotionServices().catch(()=>{});
}
$('ownerPromotionSalon').addEventListener('change',()=>refreshOwnerPromotionServices().catch(e=>$('ownerPromotionStatus').textContent='Não foi possível carregar os serviços: '+e.message));
$('ownerPromotionCancel').addEventListener('click',resetOwnerPromotionForm);
$('ownerPromotionRefresh').addEventListener('click',()=>loadOwnerPromotions(ownerProfilesCache.map(x=>x.id)));
$('ownerPromotionForm').addEventListener('submit',async event=>{
 event.preventDefault();if(!ownerSession?.user)return;
 const id=$('ownerPromotionId').value,salonId=$('ownerPromotionSalon').value,salon=ownerProfilesCache.find(x=>x.id===salonId);
 if(!salon||salon.owner_id!==ownerSession.user.id){$('ownerPromotionStatus').textContent='Escolhe um perfil que pertença à tua conta.';return;}
 const start=new Date($('ownerPromotionStart').value),end=new Date($('ownerPromotionEnd').value),value=Number($('ownerPromotionValue').value),limit=$('ownerPromotionLimit').value.trim();
 if(!Number.isFinite(start.getTime())||!Number.isFinite(end.getTime())||end<=start){$('ownerPromotionStatus').textContent='A data final deve ser posterior à data inicial.';return;}
 if(!Number.isFinite(value)||value<0||($('ownerPromotionType').value==='percentage'&&value>100)|| (limit&&(!Number.isInteger(Number(limit))||Number(limit)<1))){$('ownerPromotionStatus').textContent='Confirma o valor (percentagem até 100%) e o limite de utilizações.';return;}
 const payload={salon_id:salonId,owner_id:ownerSession.user.id,service_id:$('ownerPromotionService').value||null,name:$('ownerPromotionName').value.trim(),description:$('ownerPromotionText').value.trim(),promo_text:$('ownerPromotionText').value.trim(),promo_code:$('ownerPromotionCode').value.trim().toUpperCase()||null,discount_type:$('ownerPromotionType').value,discount_value:value,starts_at:start.toISOString(),ends_at:end.toISOString(),active:true,funded_by:'salon',terms:$('ownerPromotionTerms').value.trim()||null,max_redemptions:limit?Number(limit):null,updated_at:new Date().toISOString()};
 const button=$('ownerPromotionSave');button.disabled=true;button.textContent=id?'A actualizar…':'A publicar…';
 try{
  let result;
  if(id)result=await supabaseClient.from('promotions').update(payload).eq('id',id).eq('owner_id',ownerSession.user.id);
  else result=await supabaseClient.from('promotions').insert(payload);
  if(result.error)throw result.error;
  $('ownerPromotionStatus').textContent='Promoção guardada. A visibilidade pública respeita o início, o fim e o estado do perfil.';
  resetOwnerPromotionForm();await loadOwnerPromotions(ownerProfilesCache.map(x=>x.id));
  ownerMessage(id?'Promoção actualizada.':'Promoção criada.','success');
 }catch(error){$('ownerPromotionStatus').textContent='Não foi possível guardar a promoção: '+error.message;}
 finally{button.disabled=false;button.textContent='Publicar promoção';}
});
$('ownerPromotionList').addEventListener('click',async event=>{
 const share=event.target.closest('[data-promo-share]'),edit=event.target.closest('[data-promo-edit]'),toggle=event.target.closest('[data-promo-toggle]'),del=event.target.closest('[data-promo-delete]'),redeem=event.target.closest('[data-promo-redeem]');
 const id=share?.dataset.promoShare||edit?.dataset.promoEdit||toggle?.dataset.promoToggle||del?.dataset.promoDelete||redeem?.dataset.promoRedeem;if(!id||!ownerSession?.user)return;
 const p=ownerPromotionRows.find(x=>x.id===id);if(!p)return;
 try{
  if(share){
   const salon=ownerProfilesCache.find(x=>x.id===p.salon_id),url=new URL('./ofertas.html',location.href);url.searchParams.set('promocao',p.id);
   const message=(salon?.name||'Um salão no MOZ SALÕES')+' publicou uma campanha: '+p.name+'. Consulta os detalhes e as condições: '+url.href;
   if(navigator.share){try{await navigator.share({title:p.name,text:message,url:url.href});}catch(error){if(error.name==='AbortError')return;throw error;}}
   else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(message);ownerMessage('Link e texto da campanha copiados. Partilha com os teus clientes!','success');}
   else{window.prompt('Copia o link da campanha:',url.href);}
   return;
  }
  if(redeem){const result=await supabaseClient.rpc('register_promotion_redemption',{p_promotion_id:id});if(result.error)throw result.error;await loadOwnerPromotions(ownerProfilesCache.map(x=>x.id));ownerMessage('Utilização confirmada. Total registado: '+result.data+'.','success');return;}
  if(edit){
   $('ownerPromotionId').value=p.id;$('ownerPromotionSalon').value=p.salon_id;await refreshOwnerPromotionServices();$('ownerPromotionService').value=p.service_id||'';
   $('ownerPromotionName').value=p.name||'';$('ownerPromotionText').value=p.promo_text||p.description||'';$('ownerPromotionType').value=p.discount_type;$('ownerPromotionValue').value=p.discount_value;$('ownerPromotionCode').value=p.promo_code||'';$('ownerPromotionLimit').value=p.max_redemptions||'';$('ownerPromotionStart').value=localDateTime(p.starts_at);$('ownerPromotionEnd').value=localDateTime(p.ends_at);$('ownerPromotionTerms').value=p.terms||'';
   $('ownerPromotionCancel').hidden=false;$('ownerPromotionSave').textContent='Actualizar promoção';$('ownerPromotionForm').scrollIntoView({behavior:'smooth',block:'center'});return;
  }
  if(del){if(!confirm('Apagar definitivamente esta promoção?'))return;const r=await supabaseClient.from('promotions').delete().eq('id',id).eq('owner_id',ownerSession.user.id);if(r.error)throw r.error;}
  else{const r=await supabaseClient.from('promotions').update({active:toggle.dataset.active==='true'}).eq('id',id).eq('owner_id',ownerSession.user.id);if(r.error)throw r.error;}
  await loadOwnerPromotions(ownerProfilesCache.map(x=>x.id));ownerMessage(del?'Promoção apagada.':'Estado da promoção actualizado.','success');
 }catch(error){$('ownerPromotionStatus').textContent='Não foi possível actualizar a promoção: '+error.message;}
});

async function refreshOwnerLiveData(){
 if(!ownerSession?.user||$('ownerSection').hidden)return;
 await loadOwnerDashboard(ownerSession);
}
$('ownerNav').addEventListener('click',openOwnerSection);

$('mobileAccountNav').addEventListener('click',()=>{const target=$('ownerAccountNav').hidden?$('ownerNav'):$('ownerAccountNav');target.click();});
$('mobileRegisterNav').addEventListener('click',()=>$('publishSalonNav').click());
$('heroProviderLink').addEventListener('click',event=>{event.preventDefault();$('publishSalonNav').click();});
$('journeyProviderLink').addEventListener('click',event=>{event.preventDefault();$('publishSalonNav').click();});

$('ownerAccountNav').addEventListener('click',event=>{event.preventDefault();openOwnerSection();});
function showOwnerRegistration(type){
 $('ownerStartCard').hidden=true;$('ownerRegistration').hidden=false;
 $('providerType').value=type;$('providerTypeWrap').hidden=true;updateRegistrationType();
 $('ownerRegistration').scrollIntoView({behavior:'smooth',block:'start'});
}
$('publishSalonNav').addEventListener('click',async event=>{
 event.preventDefault();publishServiceIntent=true;publishSalonIntent=false;
 await openOwnerSection();
 $('ownerSectionTitle').textContent='Registar serviços';
 $('ownerSectionIntro').textContent='Cria uma conta gratuita ou entra para divulgar os teus serviços de beleza como profissional independente. Não precisas de possuir um salão.';
 if(ownerSession?.user){showOwnerRegistration('independent');ownerMessage('Vamos criar o teu perfil profissional independente e registar o primeiro serviço.','info');}
 else{setOwnerAuthMode('register');$('ownerFullName').focus();$('ownerSection').scrollIntoView({behavior:'smooth',block:'start'});}
});
$('ownerAddAnotherSalon').addEventListener('click',()=>showOwnerRegistration('salon'));
$('ownerStartSalonBtn').addEventListener('click',()=>showOwnerRegistration('salon'));
$('ownerStartServiceBtn').addEventListener('click',()=>showOwnerRegistration('independent'));
 const ownerExploreBtn=$('ownerExploreBtn');
 if(ownerExploreBtn)ownerExploreBtn.addEventListener('click',()=>{$('ownerSection').hidden=true;history.replaceState(null,'',location.pathname+location.search+'#saloes');$('saloes').scrollIntoView({behavior:'smooth',block:'start'});});
let ownerAuthMode='login';
let ownerAuthSubmitting=false;
function setOwnerAuthMode(mode){
 ownerAuthMode=mode;
 const registering=mode==='register';
 $('ownerFullNameWrap').hidden=!registering;
 $('ownerFullName').required=false;
 $('ownerPassword').autocomplete=registering?'new-password':'current-password';
 $('ownerLoginBtn').textContent=registering?'Criar conta':'Entrar';
 $('ownerForgotWrap').hidden=registering;
 $('ownerLoginMode').setAttribute('aria-pressed',String(!registering));
 $('ownerRegisterMode').setAttribute('aria-pressed',String(registering));
 $('ownerLoginMode').style.background=registering?'#64748b':'#102b63';
 $('ownerRegisterMode').style.background=registering?'#102b63':'#64748b';
 $('ownerRecoveryForm').hidden=true;
 $('ownerLoginForm').hidden=false;
 $('ownerMessage').hidden=true;
}
$('ownerLoginMode').addEventListener('click',()=>setOwnerAuthMode('login'));
$('ownerRegisterMode').addEventListener('click',()=>setOwnerAuthMode('register'));
setOwnerAuthMode('login');
$('ownerLoginForm').addEventListener('submit',async event=>{
 event.preventDefault();
 if(ownerAuthSubmitting)return;
 const email=$('ownerEmail').value.trim().toLowerCase();
 const password=$('ownerPassword').value;
 const fullName=$('ownerFullName').value.trim();
 // Validar antes de bloquear o formulário. Uma validação falhada nunca deixa
 // a conta presa num estado de submissão.
 if(!email){ownerMessage('Introduz o teu email.','error');return;}
 if(password.length<8){ownerMessage('A palavra-passe deve ter pelo menos 8 caracteres.','error');return;}
 if(ownerAuthMode==='register'&&!fullName){ownerMessage('Introduz o teu nome completo para criar a conta.','error');return;}
 ownerAuthSubmitting=true;
 const button=$('ownerLoginBtn');button.disabled=true;button.textContent=ownerAuthMode==='register'?'A criar conta…':'A entrar…';
 try{
  if(ownerAuthMode==='register'){
   if(!await verifyNewPassword(password,ownerMessage))return;
    const {data,error}=await supabaseClient.auth.signUp({email,password,options:{data:{full_name:fullName||''},emailRedirectTo:location.origin+location.pathname+'#registar-servicos'}});
   if(error)throw error;
   if(!data.session)ownerMessage('A conta foi criada. Se a confirmação de email estiver activa, confirma o email e depois entra para concluir o registo dos teus serviços.','success');
   else {await loadOwnerDashboard(data.session);if(publishServiceIntent||publishSalonIntent){const type=publishServiceIntent?'independent':'salon';showOwnerRegistration(type);ownerMessage(type==='independent'?'Conta criada! Agora completa o teu perfil profissional e regista o primeiro serviço.':'Conta criada! Agora preenche os dados do teu salão.','success');}else{ownerMessage('Conta criada com sucesso. Já podes explorar os salões e gerir a tua conta.','success');}}
  }else{
   const {data,error}=await supabaseClient.auth.signInWithPassword({email,password});
   if(error)throw error;
   if(!data.session)throw new Error('A autenticação não devolveu uma sessão. Tenta novamente.');
   ownerSession=data.session;
   enterOwnerWorkspace();
   $('ownerSection').hidden=false;
   $('ownerLoginForm').hidden=true;
   $('ownerDashboard').hidden=false;
   $('ownerIdentity').textContent='Sessão: '+(data.session.user.email||'proprietário');
   $('ownerSection').scrollIntoView({behavior:'smooth',block:'start'});
   await loadOwnerDashboard(data.session);
   if(publishServiceIntent||publishSalonIntent){const type=publishServiceIntent?'independent':'salon';showOwnerRegistration(type);ownerMessage(type==='independent'?'Sessão iniciada. Completa o teu perfil profissional e regista o primeiro serviço.':'Sessão iniciada. Continua o registo preenchendo os dados do teu salão.','success');}
   if(pendingBookingSalonId)showBookingForm(pendingBookingSalonId);
  }
 }catch(error){
  const message=String(error?.message||'erro de autenticação');
  const friendly=/invalid login credentials/i.test(message)?'Email ou palavra-passe incorrectos. Confirma os dados e tenta novamente.':/email not confirmed/i.test(message)?'Confirma o teu email antes de entrar.':message;
  ownerMessage('Não foi possível entrar: '+friendly,'error');
 }
 finally{button.disabled=false;button.textContent=ownerAuthMode==='register'?'Criar conta':'Entrar';ownerAuthSubmitting=false;}
});
// Não submeter automaticamente ao sair do campo da palavra-passe: tocar noutro
// controlo deve apenas permitir continuar a preencher ou navegar no formulário.
$('ownerForgotBtn').addEventListener('click',async()=>{
 const email=$('ownerEmail').value.trim().toLowerCase();
 if(!email){ownerMessage('Introduz primeiro o email da tua conta.','error');return;}
 const button=$('ownerForgotBtn');button.disabled=true;button.textContent='A enviar…';
 try{
  const {error}=await supabaseClient.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname+'?owner-recovery=1'});
  if(error)throw error;
  ownerMessage('Se existir uma conta com esse email, receberás uma mensagem para recuperar a palavra-passe.','success');
 }catch(error){ownerMessage('Não foi possível solicitar a recuperação: '+(error.message||'erro desconhecido'),'error');}
 finally{button.disabled=false;button.textContent='Esqueci-me da palavra-passe';}
});
$('ownerRecoveryForm').addEventListener('submit',async event=>{
 event.preventDefault();
 const password=$('ownerNewPassword').value,confirm=$('ownerConfirmPassword').value;
 if(password.length<8){ownerMessage('A nova palavra-passe deve ter pelo menos 8 caracteres.','error');return;}
 if(password!==confirm){ownerMessage('As palavras-passe não coincidem.','error');return;}
 const button=$('ownerRecoveryBtn');button.disabled=true;button.textContent='A guardar…';
 try{
  if(!await verifyNewPassword(password,ownerMessage))return;
  const {error}=await supabaseClient.auth.updateUser({password});
  if(error)throw error;
  $('ownerRecoveryForm').hidden=true;
  $('ownerLoginForm').hidden=false;
  $('ownerNewPassword').value='';$('ownerConfirmPassword').value='';
  ownerMessage('Palavra-passe actualizada. Já podes entrar com o email e a nova palavra-passe.','success');
  await supabaseClient.auth.signOut();
 }catch(error){ownerMessage('Não foi possível actualizar a palavra-passe: '+(error.message||'erro desconhecido'),'error');}
 finally{button.disabled=false;button.textContent='Guardar nova palavra-passe';}
});function updateRegistrationType(){
 const independent=$('providerType').value==='independent';
 $('registrationHeading').textContent=independent?'Registar profissional independente':'Registar o meu salão';
 $('registrationIntro').textContent=independent?'Divulga os teus serviços de beleza mesmo sem teres um salão. O perfil ficará pendente de aprovação.':'Preenche os dados do estabelecimento. O salão ficará pendente de aprovação.';
 $('providerNameLabel').textContent=independent?'Nome profissional':'Nome do salão';
 $('providerName').placeholder=independent?'Ex.: Ana Tranças':'Ex.: Salão Beleza';
 $('mainAddressWrap').hidden=independent;$('providerAddress').required=false;
 $('independentOptions').hidden=!independent;
 $('photoHelp').textContent=independent?'Fotografia tua ou dos teus trabalhos (opcional).':'Fotografia do estabelecimento (opcional).';
 $('salonRegisterBtn').textContent=independent?'Registar profissional e serviço':'Registar salão';
 if(independent)updateServiceModeFields();else{$('serviceAddress').required=false;$('serviceAreas').required=false;$('providerMapWrap').hidden=false;}
}
function updateServiceModeFields(){
 const mode=$('providerServiceMode').value;
 $('serviceAddressWrap').hidden=mode==='home';$('serviceAreasWrap').hidden=mode==='at_location';
 $('serviceAddress').required=mode!=='home';$('serviceAreas').required=mode!=='at_location';
 $('providerMapWrap').hidden=$('providerType').value==='independent'&&mode==='home';
}
$('providerType').addEventListener('change',updateRegistrationType);
$('providerServiceMode').addEventListener('change',updateServiceModeFields);
function populateInitialServiceCategories(){
 const select=$('firstServiceCategory');if(!select||select.options.length>1)return;
 (state.categories||[]).forEach(c=>{const o=document.createElement('option');o.value=c.id;o.textContent=c.name;select.appendChild(o);});
}
updateRegistrationType();
$('salonRegisterForm').addEventListener('submit',async event=>{
 event.preventDefault();if(!ownerSession?.user){ownerMessage('Entra primeiro na tua conta.','error');return;}
 const form=event.currentTarget,fd=new FormData(form),name=String(fd.get('name')||'').trim();
 const independent=String(fd.get('providerType'))==='independent',phone=ownerPhone(fd.get('phone')),photo=fd.get('salonPhoto');
 if(!/^2588[2-7]\d{7}$/.test(phone)){ownerMessage('Indica um número moçambicano válido, por exemplo 82xxxxxxx.','error');return;}
 if(independent&&!String(fd.get('firstService')||'').trim()){ownerMessage('Indica pelo menos um serviço, por exemplo tranças, manicure ou pedicure.','error');return;}
 if(photo&&photo.size>5*1024*1024){ownerMessage('A fotografia deve ter no máximo 5 MB.','error');return;}
 if(photo&&photo.size&&!['image/jpeg','image/png','image/webp'].includes(photo.type)){ownerMessage('Escolhe uma imagem JPG, PNG ou WEBP.','error');return;}
 const slug=name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'-'+crypto.randomUUID().slice(0,8);
 const registrationMode=independent?String(fd.get('serviceMode')||'at_location'):'at_location',privateHome=independent&&registrationMode==='home';const latRaw=privateHome?'':String(fd.get('latitude')||'').trim(),lonRaw=privateHome?'':String(fd.get('longitude')||'').trim();if(Boolean(latRaw)!==Boolean(lonRaw)){ownerMessage('Marca o ponto no mapa ou deixa as duas coordenadas vazias.','error');return;}const latitude=latRaw===''?null:Number(latRaw),longitude=lonRaw===''?null:Number(lonRaw);if((latitude!==null&&(!Number.isFinite(latitude)||latitude < -90||latitude>90))||(longitude!==null&&(!Number.isFinite(longitude)||longitude < -180||longitude>180))){ownerMessage('As coordenadas seleccionadas são inválidas.','error');return;}
 const btn=$('salonRegisterBtn');btn.disabled=true;btn.textContent='A registar…';
 try{
  const payload={owner_id:ownerSession.user.id,name,slug,phone,whatsapp:phone,province:String(fd.get('province')).trim(),district:String(fd.get('district')).trim(),city:String(fd.get('city')||'').trim()||null,neighborhood:String(fd.get('neighborhood')||'').trim()||null,address:independent?null:(String(fd.get('address')||'').trim()||null),description:String(fd.get('description')||'').trim()||null,provider_type:independent?'independent':'salon',service_mode:registrationMode,service_address:independent?(String(fd.get('serviceAddress')||'').trim()||null):null,service_areas:independent?(String(fd.get('serviceAreas')||'').trim()||null):null,latitude,longitude};
  const {data:record,error}=await supabaseClient.from('salons').insert(payload).select('id').single();if(error)throw error;
  let warning='';
  if(independent){
   const raw=String(fd.get('firstServicePrice')||'').trim();
   const {error:serviceError}=await supabaseClient.from('services').insert({salon_id:record.id,name:String(fd.get('firstService')).trim(),category_id:String(fd.get('firstServiceCategory')||'')||null,price_mzn:raw===''?null:Number(raw),active:true});
   if(serviceError)warning=' O perfil foi criado, mas o primeiro serviço não foi guardado: '+serviceError.message;
  }
  if(photo&&photo.size){
   try{
    const prepared=await optimisePortfolioImage(photo);if(prepared.size>5*1024*1024)throw new Error('A fotografia continua acima de 5 MB depois da optimização.');
    const ext=prepared.type==='image/png'?'png':prepared.type==='image/webp'?'webp':'jpg',path=ownerSession.user.id+'/'+record.id+'/'+crypto.randomUUID()+'.'+ext;
    const {data:uploaded,error:uploadError}=await supabaseClient.storage.from('salon-images').upload(path,prepared,{contentType:prepared.type,cacheControl:'31536000',upsert:false});if(uploadError)throw uploadError;
    const {error:imageError}=await supabaseClient.from('salon_images').insert({salon_id:record.id,image_path:uploaded.path,caption:independent?'Fotografia do profissional ou dos seus trabalhos':'Fotografia do estabelecimento',sort_order:0});
    if(imageError){await supabaseClient.storage.from('salon-images').remove([uploaded.path]);throw imageError;}
   }catch(photoError){warning+=' A fotografia não foi publicada: '+photoError.message;}
  }
  form.reset();$('providerType').value='salon';updateRegistrationType();
  await loadOwnerDashboard(ownerSession);$('ownerSalonManager').scrollIntoView({behavior:'smooth',block:'start'});
  ownerMessage((independent?'Perfil profissional':'Salão')+' registado gratuitamente. Estado PENDENTE; ficará visível depois da aprovação administrativa.'+warning,warning?'error':'success');
 }catch(error){ownerMessage('Não foi possível concluir o registo: '+(error.message||'erro desconhecido'),'error');}
 finally{btn.disabled=false;updateRegistrationType();}
});
$('ownerRefreshBtn').addEventListener('click',()=>loadOwnerDashboard(ownerSession));
function bookingMessage(message,type='info'){const box=$('bookingMessage');box.textContent=message;box.className='owner-message'+(type==='error'?' error':type==='success'?' success':'');box.hidden=false;}
function isValidBookingUuid(value){return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value||'').trim());}
function updateBookingTransparency(){
 const summary=$('bookingTransparencySummary');if(!summary)return;
 const salon=state.salons.find(x=>x.id===bookingSalonId);
 const service=state.services.find(x=>x.id===$('bookingService').value&&x.salon_id===bookingSalonId);
 const price=service&&service.price_mzn!==null&&Number.isFinite(Number(service.price_mzn))?(service.price_type==='from'?'A partir de ':'')+Number(service.price_mzn).toLocaleString('pt-MZ')+' MT':service?.price_type==='variable'?'Preço variável — confirma directamente com o profissional.':'Preço não publicado — confirma directamente com o profissional.';
 const date=$('bookingDate').value||'Data por escolher',time=$('bookingTime').value||'Hora por escolher';
 const duration=service?.duration_minutes?' · Duração estimada: '+formatServiceDuration(service.duration_minutes):'';const details=service?.procedure_details?.description?' · '+service.procedure_details.description:'';summary.textContent=(salon?salon.name+' · ':'')+(service?service.name+' · ':'Serviço por confirmar · ')+price+duration+details+' · '+date+' às '+time+'. O pedido fica pendente até o profissional aceitar.';
}
$('bookingService').addEventListener('change',updateBookingTransparency);
$('bookingDate').addEventListener('change',updateBookingTransparency);
$('bookingTime').addEventListener('change',updateBookingTransparency);
function showBookingForm(salonId){
 const safeSalonId=String(salonId||'').trim();
 const salon=state.salons.find(x=>x.id===safeSalonId);
 if(!isValidBookingUuid(safeSalonId)||!salon){bookingSalonId=null;bookingMessage('Não foi possível identificar o salão seleccionado. Volta ao directório e escolhe o salão novamente.','error');return false;}
 bookingSalonId=salon.id;pendingBookingSalonId=salon.id;
 $('bookingSalonName').textContent='Marcação para '+(salon?.name||'o salão')+'. O pedido só fica confirmado depois da aceitação do proprietário.';
 const select=$('bookingService');select.innerHTML='<option value="">Escolher serviço (opcional)</option>';
 uniquePublishedServices(state.services.filter(x=>x.salon_id===salonId)).forEach(x=>{const o=document.createElement('option');o.value=x.id;o.textContent=x.name+(x.price_mzn!==null?' — '+(x.price_type==='from'?'desde ':'')+Number(x.price_mzn).toLocaleString('pt-MZ')+' MT':x.price_type==='variable'?' — preço variável':'')+(x.duration_minutes?' · '+formatServiceDuration(x.duration_minutes):'');select.appendChild(o);});
 const d=new Date();$('bookingDate').min=new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
 $('bookingPhone').value=ownerSession?.user?.phone||'';updateBookingTransparency();$('bookingSection').hidden=false;$('bookingMessage').hidden=true;
 $('bookingSection').scrollIntoView({behavior:'smooth',block:'start'});
}
const PROMO_VIEW_KEY='moz-saloes-promo-views-v1';
const promoViewedInMemory=new Set();
async function recordPromotionEvent(promotionId,eventType){
 if(!promotionId)return;
 try{const {error}=await supabaseClient.from('promotion_events').insert({promotion_id:promotionId,event_type:eventType});if(error)throw error;}catch(error){console.warn('Interacção promocional não registada:',error.message);}
}
function recordPromotionViews(){
 let seen={};try{seen=JSON.parse(localStorage.getItem(PROMO_VIEW_KEY)||'{}')||{};}catch(error){}
 const today=new Date().toISOString().slice(0,10);
 Object.keys(seen).forEach(id=>{if(seen[id]!==today)delete seen[id];});
 state.promotions.forEach(p=>{if(seen[p.id]===today||promoViewedInMemory.has(p.id))return;seen[p.id]=today;promoViewedInMemory.add(p.id);recordPromotionEvent(p.id,'view');});
 try{localStorage.setItem(PROMO_VIEW_KEY,JSON.stringify(seen));}catch(error){}
}
$('results').addEventListener('click',async event=>{
 const copy=event.target.closest('[data-promo-copy]');
 if(copy){const code=copy.dataset.code;try{if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(code);else{const field=document.createElement('textarea');field.value=code;document.body.appendChild(field);field.select();document.execCommand('copy');field.remove();}copy.textContent='Copiado ✓';recordPromotionEvent(copy.dataset.promoCopy,'interest');}catch(error){copy.textContent='Código: '+code;}return;}
 const wa=event.target.closest('[data-promotion-whatsapp]');if(wa)recordPromotionEvent(wa.dataset.promotionWhatsapp,'whatsapp');
 const booking=event.target.closest('[data-promotion-booking]');if(booking)recordPromotionEvent(booking.dataset.promotionBooking,'booking');
});
$('results').addEventListener('click',async event=>{
 const b=event.target.closest('[data-book-salon]');if(!b)return;
 const selectedSalonId=String(b.getAttribute('data-book-salon')||'').trim();
 if(!isValidBookingUuid(selectedSalonId)||!state.salons.some(x=>x.id===selectedSalonId)){bookingMessage('Este salão não tem um identificador válido para a marcação. Actualiza o directório e tenta novamente.','error');return;}
 pendingBookingSalonId=selectedSalonId;
 const {data}=await supabaseClient.auth.getSession();
 if(!data?.session){await openOwnerSection();ownerMessage('Para marcar atendimento, entra ou cria uma conta gratuita. Depois poderás concluir o pedido.','info');return;}
 await loadOwnerDashboard(data.session);showBookingForm(selectedSalonId);if(b.dataset.promotionService&&state.services.some(x=>x.id===b.dataset.promotionService&&x.salon_id===selectedSalonId)){$('bookingService').value=b.dataset.promotionService;updateBookingTransparency();}
});
$('bookingCancel').addEventListener('click',()=>{$('bookingSection').hidden=true;bookingSalonId=null;pendingBookingSalonId=null;});
$('bookingForm').addEventListener('submit',async event=>{
 event.preventDefault();if(!ownerSession?.user){bookingMessage('Entra na tua conta para enviar a marcação.','error');return;}
 const phone=ownerPhone($('bookingPhone').value);
 if(!/^2588[2-7]\d{7}$/.test(phone)){bookingMessage('Indica um número moçambicano válido, por exemplo 82xxxxxxx.','error');return;}
 const salonId=String(bookingSalonId||'').trim();
 const customerId=String(ownerSession.user.id||'').trim();
 const selectedServiceId=String($('bookingService').value||'').trim();
 if(!isValidBookingUuid(salonId)||!state.salons.some(x=>x.id===salonId)){bookingMessage('O salão seleccionado perdeu a identificação. Cancela esta janela e selecciona novamente o salão.','error');return;}
 if(!isValidBookingUuid(customerId)){bookingMessage('Não foi possível identificar a tua conta. Termina a sessão e entra novamente.','error');return;}
 if(selectedServiceId&&(!isValidBookingUuid(selectedServiceId)||!state.services.some(x=>x.id===selectedServiceId&&x.salon_id===salonId))){bookingMessage('O serviço seleccionado já não pertence a este salão. Actualiza a página e escolhe novamente.','error');return;}
 const payload={salon_id:salonId,service_id:selectedServiceId||null,customer_id:customerId,customer_phone:phone,appointment_date:$('bookingDate').value,appointment_time:$('bookingTime').value,customer_note:$('bookingNote').value.trim()||null,status:'pending'};
 const button=$('bookingSubmit');button.disabled=true;button.textContent='A enviar…';
 try{const {data:created,error}=await supabaseClient.from('appointments').insert(payload).select('id').single();if(error)throw error;
 bookingMessage('Pedido enviado. Aguarda a resposta do salão; ainda não está confirmado. Código de referência: '+appointmentReference(created.id)+'. Guarda este código para identificar o pedido.','success');$('bookingForm').reset();await loadOwnerDashboard(ownerSession);
 }catch(error){bookingMessage('Não foi possível enviar a marcação: '+(error.message||'erro desconhecido'),'error');}
 finally{button.disabled=false;button.textContent='Enviar pedido de marcação';}
});
function appointmentReference(id){const code=String(id||'').replace(/[^a-f0-9]/gi,'').slice(0,10).toUpperCase();return code?'MZ-'+code:'MZ-PENDENTE';}
function appointmentStatusLabel(status){return ({pending:'Pendente',reschedule_proposed:'Novo horário proposto — aguarda cliente',accepted:'Aceite',rejected:'Recusada',cancelled:'Cancelada',completed:'Concluída'})[status]||status;}
function stopAppointmentPolling(){if(appointmentPollTimer){clearInterval(appointmentPollTimer);appointmentPollTimer=null;}appointmentPollUserId=null;appointmentPollSalonIds=[];appointmentPollBusy=false;appointmentKnownPendingIds=new Set();appointmentHasLoaded=false;}
function startAppointmentPolling(userId,salonIds){
 if(appointmentPollUserId!==userId){appointmentKnownPendingIds=new Set();appointmentHasLoaded=false;}
 appointmentPollUserId=userId;appointmentPollSalonIds=[...salonIds];
 if(appointmentPollTimer)clearInterval(appointmentPollTimer);
 appointmentPollTimer=setInterval(refreshAppointmentFeed,30000);
}
function updateOwnerNotificationCenter(pendingCount){
 const summary=$('ownerPendingSummary');if(!summary)return;
 summary.textContent=pendingCount?'Tens pedidos de marcação que precisam da tua atenção.':'Não tens pedidos de marcação pendentes neste momento.';
}
function renderUserNotifications(){
 const list=$('ownerNotificationList'),markAll=$('ownerMarkAllNotificationsRead');
 if(!list)return;
 if(markAll)markAll.disabled=!userNotificationRows.some(n=>!n.read_at);
 if(!userNotificationRows.length){list.innerHTML='<div class="user-notification-empty">Ainda não tens notificações. Quando houver novidades sobre as tuas marcações, aparecerão aqui.</div>';return;}
 list.innerHTML=userNotificationRows.map(n=>{
  const date=n.created_at?new Date(n.created_at).toLocaleString('pt-MZ',{dateStyle:'short',timeStyle:'short'}):'';
  const icon=n.notification_type==='appointment_new'?'📅':n.notification_type==='appointment_accepted'?'✓':n.notification_type==='appointment_rejected'?'↩':n.notification_type==='appointment_reschedule_proposed'?'🕒':'🔔';
  return '<article class="user-notification-item'+(n.read_at?'':' unread')+'"><div class="user-notification-top"><strong>'+icon+' '+safe(n.title)+'</strong><time>'+safe(date)+'</time></div><p>'+safe(n.message)+'</p>'+(n.read_at?'':'<button type="button" data-notification-open="'+safe(n.id)+'">Abrir aviso</button>')+'</article>';
 }).join('');
}
async function loadUserNotifications(userId=userNotificationUserId){
 if(!userId||userNotificationLoading)return;
 const cacheKey='moz-saloes:notifications:v1:'+userId,queueKey='moz-saloes:notification-read-queue:v1:'+userId;
 if(!navigator.onLine){
  try{const cached=JSON.parse(localStorage.getItem(cacheKey)||'[]');if(ownerSession?.user?.id===userId&&Array.isArray(cached)){userNotificationRows=cached;renderUserNotifications();}}catch(error){console.warn('Não foi possível abrir o arquivo local de notificações:',error);}
  return;
 }
 userNotificationLoading=true;
 try{
  let queued=[];try{queued=JSON.parse(localStorage.getItem(queueKey)||'[]');}catch{}
  if(Array.isArray(queued)&&queued.length){
   const {error:syncError}=await supabaseClient.from('user_notifications').update({read_at:new Date().toISOString()}).eq('recipient_id',userId).in('id',queued).is('read_at',null);
   if(!syncError)localStorage.removeItem(queueKey);
  }
  const {data,error}=await supabaseClient.from('user_notifications').select('id,notification_type,title,message,entity_type,entity_id,metadata,read_at,created_at').eq('recipient_id',userId).order('created_at',{ascending:false}).limit(30);
  if(error)throw error;
  if(ownerSession?.user?.id!==userId)return;
  userNotificationRows=data||[];
  try{localStorage.setItem(cacheKey,JSON.stringify(userNotificationRows));}catch(storageError){console.warn('Não foi possível guardar notificações para consulta offline:',storageError);}
  renderUserNotifications();
 }catch(error){
  console.warn('Não foi possível actualizar as notificações da conta:',error);
  try{const cached=JSON.parse(localStorage.getItem(cacheKey)||'[]');if(ownerSession?.user?.id===userId&&Array.isArray(cached)){userNotificationRows=cached;renderUserNotifications();}}catch{}
 }
 finally{userNotificationLoading=false;}
}
async function markUserNotificationRead(id){
 const userId=ownerSession?.user?.id;if(!userId||!id)return;
 if(!navigator.onLine){
  const now=new Date().toISOString();userNotificationRows=userNotificationRows.map(n=>n.id===id?{...n,read_at:n.read_at||now}:n);
  try{localStorage.setItem('moz-saloes:notifications:v1:'+userId,JSON.stringify(userNotificationRows));const key='moz-saloes:notification-read-queue:v1:'+userId,queue=JSON.parse(localStorage.getItem(key)||'[]');if(!queue.includes(id))queue.push(id);localStorage.setItem(key,JSON.stringify(queue));}catch(error){console.warn('Não foi possível guardar a leitura offline:',error);}
  renderUserNotifications();return;
 }
 const {error}=await supabaseClient.from('user_notifications').update({read_at:new Date().toISOString()}).eq('id',id).eq('recipient_id',userId).is('read_at',null);
 if(error){ownerMessage('Não foi possível marcar a notificação como lida: '+error.message,'error');return;}
 await loadUserNotifications(userId);
}
function showUserSystemNotification(n){
 if(!n||!('Notification' in window)||Notification.permission!=='granted'||!document.hidden)return;
 const options={body:'Tens uma nova mensagem. Abre o MOZ SALÕES para consultar.',icon:'./favicon.svg',badge:'./favicon.svg',tag:'moz-saloes-message-'+n.id,data:{url:'./#owner'}};
 if('serviceWorker' in navigator){navigator.serviceWorker.ready.then(reg=>reg.showNotification('MOZ SALÕES',options)).catch(()=>{});}
 else{try{new Notification('MOZ SALÕES',options);}catch{}}
}
function stopUserNotificationSync(){
 if(userNotificationPollTimer){clearInterval(userNotificationPollTimer);userNotificationPollTimer=null;}
 if(userNotificationChannel){supabaseClient.removeChannel(userNotificationChannel);userNotificationChannel=null;}
 if(userNotificationUserId){try{localStorage.removeItem('moz-saloes:notifications:v1:'+userNotificationUserId);localStorage.removeItem('moz-saloes:notification-read-queue:v1:'+userNotificationUserId);}catch{}}
 userNotificationUserId=null;userNotificationRows=[];userNotificationLoading=false;renderUserNotifications();
}
function startUserNotificationSync(userId){
 if(!userId||realtimeCircuitOpen)return;
 if(userNotificationUserId===userId&&userNotificationChannel){loadUserNotifications(userId);return;}
 stopUserNotificationSync();userNotificationUserId=userId;
 loadUserNotifications(userId);
 userNotificationChannel=supabaseClient.channel('moz-saloes-user-notifications-'+userId)
  .on('postgres_changes',{event:'*',schema:'public',table:'user_notifications',filter:'recipient_id=eq.'+userId},payload=>{
   if(payload.eventType==='INSERT'&&payload.new?.recipient_id===userId){showUserSystemNotification(payload.new);refreshAppointmentFeed();}
   loadUserNotifications(userId);
  }).subscribe(status=>{if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'){stopRealtimeReconnects();console.warn('Notificações em tempo real suspensas após falha; não serão feitas reconexões repetidas.');}});
 userNotificationPollTimer=setInterval(()=>loadUserNotifications(userId),45000);
}
$('ownerNotificationList').addEventListener('click',async event=>{
 const button=event.target.closest('[data-notification-open]');if(!button)return;
 const id=button.dataset.notificationOpen,row=userNotificationRows.find(n=>n.id===id);
 await markUserNotificationRead(id);
 if(row?.notification_type==='appointment_new')$('ownerAppointmentsCard').scrollIntoView({behavior:'smooth',block:'start'});
 else $('customerAppointments').scrollIntoView({behavior:'smooth',block:'start'});
});
$('ownerMarkAllNotificationsRead').addEventListener('click',async()=>{
 const userId=ownerSession?.user?.id;if(!userId)return;
 const button=$('ownerMarkAllNotificationsRead');button.disabled=true;const now=new Date().toISOString();
 if(!navigator.onLine){
  const ids=userNotificationRows.filter(n=>!n.read_at).map(n=>n.id);userNotificationRows=userNotificationRows.map(n=>({...n,read_at:n.read_at||now}));
  try{localStorage.setItem('moz-saloes:notifications:v1:'+userId,JSON.stringify(userNotificationRows));const key='moz-saloes:notification-read-queue:v1:'+userId,queue=JSON.parse(localStorage.getItem(key)||'[]');localStorage.setItem(key,JSON.stringify([...new Set([...queue,...ids])]));}catch(error){console.warn('Não foi possível guardar as leituras offline:',error);}
  renderUserNotifications();button.disabled=false;return;
 }
 const {error}=await supabaseClient.from('user_notifications').update({read_at:now}).eq('recipient_id',userId).is('read_at',null);
 if(error){ownerMessage('Não foi possível actualizar as notificações: '+error.message,'error');button.disabled=false;return;}
 await loadUserNotifications(userId);
});
async function notifyOwnerAboutPendingAppointments(count){
 if(!count||!('Notification' in window)||Notification.permission!=='granted')return;
 const title=count===1?'Nova marcação recebida':'Novas marcações recebidas';
 const options={body:count===1?'Tens um novo pedido de atendimento. Abre o MOZ SALÕES para responder.':'Recebeste '+count+' novos pedidos. Abre o MOZ SALÕES para responder.',icon:'./favicon.svg',badge:'./favicon.svg',tag:'moz-saloes-pending-appointments',renotify:true,data:{url:'./#owner'}};
 try{if('serviceWorker' in navigator){const registration=await navigator.serviceWorker.ready;if(registration&&registration.showNotification){await registration.showNotification(title,options);return;}}new Notification(title,options);}catch(error){console.warn('Não foi possível apresentar a notificação do sistema:',error);}
}
async function refreshAppointmentFeed(){
 if(!ownerSession?.user||!appointmentPollUserId||ownerSession.user.id!==appointmentPollUserId||appointmentPollBusy||!navigator.onLine)return;
 appointmentPollBusy=true;
 try{await loadAppointments(appointmentPollUserId,appointmentPollSalonIds);}
 catch(error){const notice=$('ownerAppointmentNotice');notice.textContent='Sem ligação neste momento. Os pedidos continuam guardados; vamos tentar actualizar quando a Internet voltar.';notice.hidden=false;}
 finally{appointmentPollBusy=false;}
}
window.addEventListener('online',()=>{if(ownerSession?.user){refreshAppointmentFeed();loadUserNotifications(ownerSession.user.id);}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(ownerSession?.user){refreshOwnerLiveData();refreshAppointmentFeed();loadUserNotifications(ownerSession.user.id);}else if(!directoryLoaded)init();}});
let ownerInventoryRows=[];
let ownerInventorySalonIds=[];
let ownerInventoryHandlersBound=false;
function ownerInventoryStatus(message,type='info'){
 const el=$('ownerInventoryStatus');if(!el)return;
 el.textContent=message;el.className='owner-muted wide'+(type==='error'?' error':type==='success'?' success':'');
}
function renderOwnerInventory(){
 const salonId=$('ownerInventorySalon')?.value||'';
 const rows=ownerInventoryRows.filter(item=>item.salon_id===salonId);
 const low=rows.filter(item=>Number(item.minimum_quantity)>0&&Number(item.quantity)<=Number(item.minimum_quantity));
 $('ownerInventoryStats').innerHTML=[['Artigos',rows.length],['Stock baixo',low.length]].map(([label,value])=>'<div class="owner-stat"><small>'+safe(label)+'</small><strong>'+value+'</strong></div>').join('');
 $('ownerInventoryList').innerHTML=rows.length?rows.map(item=>{
  const isLow=Number(item.minimum_quantity)>0&&Number(item.quantity)<=Number(item.minimum_quantity);
  return '<div class="owner-row" data-inventory-item="'+safe(item.id)+'"><div><strong>'+safe(item.name)+'</strong><div class="owner-muted">'+safe(item.category)+' · '+safe(String(item.quantity))+' '+safe(item.unit)+' · Alerta: '+safe(String(item.minimum_quantity))+' '+safe(item.unit)+'</div></div><div class="owner-actions"><span class="pill">'+(isLow?'Stock baixo':'Disponível')+'</span><button type="button" class="btn" data-inventory-edit="'+safe(item.id)+'">Editar</button><button type="button" class="btn" data-inventory-delete="'+safe(item.id)+'" style="background:#64748b">Eliminar</button></div></div>';
 }).join(''):'<span class="owner-muted">Ainda não registaste produtos ou materiais para este perfil.</span>';
}
function resetOwnerInventoryForm(){
 $('ownerInventoryForm').reset();$('ownerInventoryItemId').value='';$('ownerInventoryQuantity').value='0';$('ownerInventoryMinimum').value='1';$('ownerInventorySave').textContent='Adicionar ao stock';$('ownerInventoryCancel').hidden=true;
}
async function loadOwnerInventory(salonIds){
 const card=$('ownerInventoryCard');if(!card)return;
 ownerInventorySalonIds=salonIds.slice();card.hidden=!salonIds.length;
 if(!salonIds.length){ownerInventoryRows=[];return;}
 const select=$('ownerInventorySalon'),previous=select.value;
 select.innerHTML='';
 ownerProfilesCache.forEach(s=>{const option=document.createElement('option');option.value=s.id;option.textContent=s.name;select.appendChild(option);});
 if(salonIds.includes(previous))select.value=previous;
 const {data,error}=await supabaseClient.from('salon_inventory_items').select('id,salon_id,name,category,quantity,unit,minimum_quantity,created_at,updated_at').in('salon_id',salonIds).order('name');
 if(error)throw error;
 ownerInventoryRows=data||[];renderOwnerInventory();
 if(!ownerInventoryHandlersBound){
  ownerInventoryHandlersBound=true;
  select.addEventListener('change',renderOwnerInventory);
  $('ownerInventoryCancel').addEventListener('click',resetOwnerInventoryForm);
  $('ownerInventoryForm').addEventListener('submit',async event=>{
   event.preventDefault();
   const salonId=select.value,name=$('ownerInventoryName').value.trim(),quantity=Number($('ownerInventoryQuantity').value),minimum=Number($('ownerInventoryMinimum').value),id=$('ownerInventoryItemId').value;
   if(!ownerInventorySalonIds.includes(salonId)||name.length<2||!Number.isFinite(quantity)||quantity<0||!Number.isFinite(minimum)||minimum<0){ownerInventoryStatus('Confirma o perfil, o nome e as quantidades indicadas.','error');return;}
   const payload={salon_id:salonId,name,category:$('ownerInventoryCategory').value,quantity,unit:$('ownerInventoryUnit').value,minimum_quantity:minimum};
   const button=$('ownerInventorySave');button.disabled=true;button.textContent='A guardar…';
   try{
    const result=id?await supabaseClient.from('salon_inventory_items').update({name,category:payload.category,quantity,unit:payload.unit,minimum_quantity:minimum}).eq('id',id).eq('salon_id',salonId):await supabaseClient.from('salon_inventory_items').insert(payload);
    if(result.error)throw result.error;
    resetOwnerInventoryForm();await loadOwnerInventory(salonIds);ownerInventoryStatus('Stock actualizado com sucesso.','success');
   }catch(error){ownerInventoryStatus('Não foi possível guardar o artigo: '+(error.message||'erro desconhecido'),'error');}
   finally{button.disabled=false;button.textContent=$('ownerInventoryItemId').value?'Guardar alterações':'Adicionar ao stock';}
  });
  $('ownerInventoryList').addEventListener('click',async event=>{
   const edit=event.target.closest('[data-inventory-edit]'),remove=event.target.closest('[data-inventory-delete]');
   if(edit){
    const item=ownerInventoryRows.find(row=>row.id===edit.dataset.inventoryEdit&&row.salon_id===select.value);if(!item)return;
    $('ownerInventoryItemId').value=item.id;$('ownerInventoryName').value=item.name;$('ownerInventoryCategory').value=item.category;$('ownerInventoryQuantity').value=item.quantity;$('ownerInventoryUnit').value=item.unit;$('ownerInventoryMinimum').value=item.minimum_quantity;$('ownerInventorySave').textContent='Guardar alterações';$('ownerInventoryCancel').hidden=false;$('ownerInventoryName').focus();return;
   }
   if(remove){
    const item=ownerInventoryRows.find(row=>row.id===remove.dataset.inventoryDelete&&row.salon_id===select.value);if(!item||!window.confirm('Eliminar '+item.name+' do controlo de stock?'))return;
    remove.disabled=true;
    try{const {error}=await supabaseClient.from('salon_inventory_items').delete().eq('id',item.id).eq('salon_id',select.value);if(error)throw error;await loadOwnerInventory(salonIds);ownerInventoryStatus('Artigo eliminado.','success');}
    catch(error){ownerInventoryStatus('Não foi possível eliminar: '+(error.message||'erro desconhecido'),'error');}
    finally{remove.disabled=false;}
   }
  });
  $('ownerInventoryExport').addEventListener('click',()=>{
   const rows=ownerInventoryRows.filter(item=>item.salon_id===select.value);
   const quote=value=>{let text=String(value??'');if(/^[=+@\-\t\r]/.test(text))text="'"+text;return '"'+text.replace(/"/g,'""')+'"';};
   const csv=[['Artigo','Categoria','Quantidade','Unidade','Alerta mínimo'],...rows.map(item=>[item.name,item.category,item.quantity,item.unit,item.minimum_quantity])].map(row=>row.map(quote).join(',')).join('\r\n');
   const blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='moz-saloes-stock.csv';link.click();URL.revokeObjectURL(url);
  });
 }
}
let ownerAppointmentRows=[];
function filteredOwnerAppointments(){
 const status=$('ownerAppointmentFilter')?.value||'all',date=$('ownerAppointmentDate')?.value||'',query=String($('ownerAppointmentSearch')?.value||'').trim().toLowerCase();
 return ownerAppointmentRows.filter(a=>{
  if(status!=='all'&&a.status!==status)return false;
  if(date&&a.appointment_date!==date)return false;
  if(query){const salon=state.salons.find(x=>x.id===a.salon_id)?.name||'',service=state.services.find(x=>x.id===a.service_id)?.name||'',haystack=[salon,service,a.customer_phone,a.customer_note,appointmentReference(a.id)].join(' ').toLowerCase();if(!haystack.includes(query))return false;}
  return true;
 });
}
function ownerCustomerDirectory(){
 const grouped=new Map();
 ownerAppointmentRows.forEach(a=>{
  if(['rejected','cancelled'].includes(a.status))return;
  const phone=ownerPhone(a.customer_phone);if(!phone)return;
  const key=phone;
  if(!grouped.has(key))grouped.set(key,{phone,displayPhone:a.customer_phone,appointments:[],completedVisits:0,lastDate:'',lastTime:'',lastService:'',lastSalon:''});
  const item=grouped.get(key);item.appointments.push(a);if(a.status==='completed')item.completedVisits++;
  const date=String(a.appointment_date||''),time=String(a.appointment_time||'');
  if((date+' '+time)>(item.lastDate+' '+item.lastTime)){
   item.lastDate=date;item.lastTime=time;
   item.lastService=state.services.find(x=>x.id===a.service_id)?.name||'Serviço';
   item.lastSalon=state.salons.find(x=>x.id===a.salon_id)?.name||'Salão';
  }
 });
 return [...grouped.values()].sort((a,b)=>(b.lastDate+' '+b.lastTime).localeCompare(a.lastDate+' '+a.lastTime));
}
function renderOwnerCustomerInsights(){
 const root=$('ownerCustomerList');if(!root)return;
 const all=ownerCustomerDirectory(),query=String($('ownerCustomerSearch')?.value||'').trim().toLowerCase();
 const reward=String($('ownerLoyaltyReward')?.value||'um benefício especial').trim().slice(0,120)||'um benefício especial';
 const rows=all.filter(x=>(x.displayPhone+' '+x.lastService+' '+x.lastSalon).toLowerCase().includes(query));
 const repeated=all.filter(x=>x.appointments.length>1).length,total=all.reduce((n,x)=>n+x.appointments.length,0),loyal=all.filter(x=>x.completedVisits>=5).length;
 $('ownerCustomerCount').textContent=all.length+' contacto(s)';
 $('ownerCustomerStats').innerHTML=[['Contactos',all.length],['Com várias marcações',repeated],['Atendimentos concluídos',all.reduce((n,x)=>n+x.completedVisits,0)],['Benefícios desbloqueados',loyal]].map(x=>'<div class="owner-stat"><small>'+x[0]+'</small><strong>'+x[1]+'</strong></div>').join('');
 root.innerHTML=rows.length?rows.map(x=>{
  const progress=Math.min(5,x.completedVisits),percent=Math.round(progress/5*100),remaining=Math.max(0,5-x.completedVisits);
  const reminder=x.completedVisits>=5
   ?'Olá! Obrigado por escolheres o nosso salão. Já completaste 5 atendimentos connosco e desbloqueaste '+reward+'. Contacta-nos para combinar como usufruir deste benefício. Até breve!'
   :'Olá! Tudo bem? Gostaríamos de saber se pretende voltar a marcar '+x.lastService+'. Estamos disponíveis para ajudar a escolher um horário. Até breve!';
  const link='<a class="btn" href="https://wa.me/'+safe(x.phone)+'?text='+encodeURIComponent(reminder)+'" target="_blank" rel="noopener noreferrer">'+(x.completedVisits>=5?'Preparar mensagem do benefício':'Preparar lembrete')+'</a>';
  const loyalty='<div class="owner-loyalty-progress"><div class="owner-loyalty-heading"><strong>Cartão de fidelidade</strong><small>'+x.completedVisits+'/5 atendimentos concluídos</small></div><div class="owner-service-meter" role="progressbar" aria-label="Progresso do cartão de fidelidade" aria-valuemin="0" aria-valuemax="5" aria-valuenow="'+progress+'"><span style="width:'+percent+'%"></span></div><small class="owner-muted">'+(x.completedVisits>=5?'Benefício desbloqueado. O salão confirma e entrega o benefício directamente.':'Faltam '+remaining+' atendimento(s) concluído(s) para desbloquear o benefício.')+'</small></div>';
  return '<div class="owner-row"><div><strong>'+safe(x.displayPhone)+'</strong><div class="owner-muted">'+x.appointments.length+' marcação(ões) válidas · Última: '+safe(x.lastDate)+' '+safe(String(x.lastTime).slice(0,5))+'</div><div class="owner-muted">'+safe(x.lastService)+' · '+safe(x.lastSalon)+'</div>'+loyalty+'</div>'+link+'</div>';
 }).join(''):'<span class="owner-muted">'+(all.length?'Nenhum contacto corresponde à pesquisa.':'Os contactos aparecerão aqui depois de receberes marcações com números válidos.')+'</span>';
}
$('ownerCustomerSearch')?.addEventListener('input',renderOwnerCustomerInsights);
$('ownerLoyaltyReward')?.addEventListener('input',renderOwnerCustomerInsights);
$('ownerCustomerExport')?.addEventListener('click',()=>{
 const rows=ownerCustomerDirectory(),cell=value=>{const v=String(value??'');return '"'+(/^[=+@-]/.test(v)?("'"+v):v).replace(/"/g,'""')+'"';};
 const csv=[['Contacto','Marcações válidas','Última data','Última hora','Último serviço','Último salão'],...rows.map(x=>[x.displayPhone,x.appointments.length,x.lastDate,String(x.lastTime).slice(0,5),x.lastService,x.lastSalon])].map(row=>row.map(cell).join(';')).join('\r\n');
 const blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='moz-saloes-clientes.csv';link.click();URL.revokeObjectURL(url);
});
function renderOwnerBusinessCenter(){
 const metrics=$('ownerManagementMetrics');if(!metrics)return;
 const range=$('ownerInsightsRange')?.value||'30',today=new Date(),todayKey=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-');
 const cutoff=new Date(today.getFullYear(),today.getMonth(),today.getDate());if(range!=='all')cutoff.setDate(cutoff.getDate()-Number(range)+1);
 const cutoffKey=[cutoff.getFullYear(),String(cutoff.getMonth()+1).padStart(2,'0'),String(cutoff.getDate()).padStart(2,'0')].join('-');
 const selected=ownerAppointmentRows.filter(a=>(range==='all'||String(a.appointment_date||'')>=cutoffKey));
 const valid=selected.filter(a=>!['rejected','cancelled'].includes(a.status));
 const pending=valid.filter(a=>a.status==='pending').length,completed=valid.filter(a=>a.status==='completed').length;
 const customers=ownerCustomerDirectory(),repeat=customers.filter(c=>c.appointments.length>1).length;
 const todayCount=ownerAppointmentRows.filter(a=>a.appointment_date===todayKey&&!['rejected','cancelled'].includes(a.status)).length;
 metrics.innerHTML=[['Atendimentos válidos',valid.length],['A aguardar resposta',pending],['Concluídos',completed],['Clientes recorrentes',repeat]].map(([label,value])=>'<div class="owner-management-metric"><small>'+label+'</small><strong>'+value+'</strong></div>').join('');
 const renderBars=(id,items,empty)=>{const root=$(id);if(!root)return;if(!items.length){root.innerHTML='<p class="owner-muted">'+empty+'</p>';return;}const max=Math.max(1,...items.map(x=>x.count));root.innerHTML=items.map(x=>'<div class="owner-insight-row"><strong>'+safe(x.label)+'</strong><small>'+x.count+'</small><div class="owner-insight-track"><span style="width:'+Math.max(5,Math.round(x.count/max*100))+'%"></span></div></div>').join('');};
 const services=new Map();valid.forEach(a=>{const name=state.services.find(s=>s.id===a.service_id)?.name||'Serviço';services.set(name,(services.get(name)||0)+1);});
 renderBars('ownerTopServices',[...services].map(([label,count])=>({label,count})).sort((a,b)=>b.count-a.count).slice(0,5),'Ainda não há marcações válidas neste período.');
 const hours=new Map();valid.forEach(a=>{const raw=String(a.appointment_time||'').slice(0,2),hour=/^\d{2}$/.test(raw)?raw+':00':'Hora não indicada';hours.set(hour,(hours.get(hour)||0)+1);});
 renderBars('ownerPeakHours',[...hours].map(([label,count])=>({label,count})).sort((a,b)=>b.count-a.count).slice(0,5),'Ainda não há horários suficientes para comparar.');
 const weekdays=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'],days=new Map();valid.forEach(a=>{const d=new Date(String(a.appointment_date||'')+'T12:00:00');if(!Number.isNaN(d.getTime())){const label=weekdays[d.getDay()];days.set(label,(days.get(label)||0)+1);}});
 renderBars('ownerPeakDays',[...days].map(([label,count])=>({label,count})).sort((a,b)=>b.count-a.count).slice(0,5),'Ainda não há dados suficientes para comparar os dias.');
 const foot=$('ownerManagementCenter')?.querySelector('.owner-management-footnote');if(foot)foot.textContent='Hoje tens '+todayCount+' marcação(ões) válida(s). Os indicadores excluem marcações recusadas e canceladas; não representam receitas.';
}
$('ownerInsightsRange')?.addEventListener('change',renderOwnerBusinessCenter);
$('ownerManagementCenter')?.addEventListener('click',event=>{
 const button=event.target.closest('[data-owner-shortcut]');if(!button)return;
 const targets={agenda:'ownerAppointmentsCard',clients:'ownerCustomerInsights',promotion:'ownerGrowthKit'};
 if(targets[button.dataset.ownerShortcut]){const target=$(targets[button.dataset.ownerShortcut]);if(target){target.scrollIntoView({behavior:'smooth',block:'start'});return;}}
 const settings={services:'ownerServicesSettings',hours:'ownerHoursSettings',portfolio:'ownerPortfolioSettings',profile:'ownerAdvancedProfile'}[button.dataset.ownerShortcut];
 if(settings){$('ownerSettingsHub').hidden=false;const trigger=document.querySelector('[data-settings-target="'+settings+'"]');if(trigger)trigger.click();}
});
function renderOwnerAppointments(){
 const root=$('ownerAppointments');if(!root)return;
 const rows=filteredOwnerAppointments(),salonName=id=>state.salons.find(x=>x.id===id)?.name||'Salão',serviceName=id=>state.services.find(x=>x.id===id)?.name||'Serviço';
 $('ownerAppointmentFilterSummary').textContent='A mostrar '+rows.length+' de '+ownerAppointmentRows.length+' marcação(ões).';
 renderOwnerCustomerInsights();
 renderOwnerBusinessCenter();
 root.innerHTML=rows.length?rows.map(a=>{
  const phone=ownerPhone(a.customer_phone),contact=phone?'<a class="btn" href="https://wa.me/'+safe(phone)+'" target="_blank" rel="noopener noreferrer">Contactar no WhatsApp</a>':'';
  return '<div class="owner-row" data-owner-appointment="'+safe(a.id)+'"><div><strong>'+safe(salonName(a.salon_id))+' · '+safe(serviceName(a.service_id))+'</strong><div class="owner-muted">'+safe(a.appointment_date)+' às '+safe(String(a.appointment_time).slice(0,5))+' · '+safe(a.customer_phone)+'</div><div class="owner-muted">Referência: <strong>'+safe(appointmentReference(a.id))+'</strong></div><div class="owner-muted">'+safe(a.customer_note||'')+'</div>'+(a.status==='reschedule_proposed'?'<div class="owner-muted">Proposta enviada: '+safe(a.proposed_appointment_date||'')+' às '+safe(String(a.proposed_appointment_time||'').slice(0,5))+' · À espera da resposta do cliente.</div>':'')+'</div><div><strong>'+safe(appointmentStatusLabel(a.status))+'</strong><div class="owner-actions">'+contact+(a.status==='pending'?'<button class="btn" data-appointment-action="accepted" data-appointment-id="'+safe(a.id)+'">Aceitar horário</button><button class="btn" style="background:#64748b" data-appointment-action="rejected" data-appointment-id="'+safe(a.id)+'">Recusar</button>':'')+'</div></div></div>';
 }).join(''):'<span class="owner-muted">'+(ownerAppointmentRows.length?'Não há marcações para estes filtros.':'Ainda não recebeste pedidos de marcação.')+'</span>';
}
['ownerAppointmentFilter','ownerAppointmentDate','ownerAppointmentSearch'].forEach(id=>$(id)?.addEventListener('input',renderOwnerAppointments));
$('ownerAppointmentClearFilters')?.addEventListener('click',()=>{$('ownerAppointmentFilter').value='all';$('ownerAppointmentDate').value='';$('ownerAppointmentSearch').value='';renderOwnerAppointments();});
$('ownerAppointmentExport')?.addEventListener('click',()=>{
 const rows=filteredOwnerAppointments(),salonName=id=>state.salons.find(x=>x.id===id)?.name||'Salão',serviceName=id=>state.services.find(x=>x.id===id)?.name||'Serviço';
 const cell=value=>{const v=String(value??'');return '"'+(/^[=+@-]/.test(v)?("'"+v):v).replace(/"/g,'""')+'"';};
 const csv=[['Referência','Salão','Serviço','Data','Hora','Estado','Contacto','Nota'],...rows.map(a=>[appointmentReference(a.id),salonName(a.salon_id),serviceName(a.service_id),a.appointment_date,String(a.appointment_time||'').slice(0,5),appointmentStatusLabel(a.status),a.customer_phone,a.customer_note||''])].map(row=>row.map(cell).join(';')).join('\r\n');
 const blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='moz-saloes-agenda.csv';link.click();URL.revokeObjectURL(url);
});
async function loadAppointments(userId,salonIds){
 const ownerBox=$('ownerAppointments'),customerBox=$('customerAppointments');
 const [own, mine]=await Promise.all([
  salonIds.length?supabaseClient.from('appointments').select('*').in('salon_id',salonIds).order('appointment_date').order('appointment_time'):Promise.resolve({data:[],error:null}),
  supabaseClient.from('appointments').select('*').eq('customer_id',userId).order('appointment_date',{ascending:false})
 ]);
 if(own.error)throw own.error;if(mine.error)throw mine.error;
 const statusCounts=(own.data||[]).reduce((acc,a)=>{acc[a.status]=(acc[a.status]||0)+1;return acc;},{});$('ownerAppointmentStats').innerHTML=[['Total',(own.data||[]).length],['Pendentes',statusCounts.pending||0],['Aceites',statusCounts.accepted||0],['Recusadas',statusCounts.rejected||0],['Canceladas',statusCounts.cancelled||0],['Concluídas',statusCounts.completed||0]].map(x=>'<div class="owner-stat"><small>'+x[0]+'</small><strong>'+x[1]+'</strong></div>').join('');
 const pending=(own.data||[]).filter(a=>a.status==='pending');
 updateOwnerNotificationCenter(pending.length);
 const fresh=pending.filter(a=>!appointmentKnownPendingIds.has(a.id));
 const firstSnapshot=!appointmentHasLoaded;
 appointmentKnownPendingIds=new Set(pending.map(a=>a.id));appointmentHasLoaded=true;
 const notice=$('ownerAppointmentNotice');notice.hidden=false;notice.className='appointment-notice'+(pending.length?'':' empty');
 notice.textContent=pending.length?'Tens '+pending.length+' pedido(s) de marcação pendente(s). '+(firstSnapshot?'Consulta os detalhes e aceita ou recusa cada pedido.':fresh.length?'Chegou um novo pedido de marcação. Consulta os detalhes abaixo.':'Os pedidos continuam à tua espera.'):'Não tens pedidos de marcação pendentes neste momento. O MOZ SALÕES verifica novas marcações automaticamente enquanto esta página estiver aberta.';
 // O Web Push do servidor trata os avisos em segundo plano; evita duplicar notificações locais.
 ownerAppointmentRows=own.data||[];renderOwnerAppointments();
 customerBox.innerHTML=(mine.data||[]).length?mine.data.map(a=>'<div class="owner-row" data-customer-appointment="'+safe(a.id)+'"><div><strong>'+safe(salonName(a.salon_id))+' · '+safe(serviceName(a.service_id))+'</strong><div class="owner-muted">'+safe(a.appointment_date)+' às '+safe(String(a.appointment_time).slice(0,5))+'</div><div class="owner-muted">Referência: <strong>'+safe(appointmentReference(a.id))+'</strong></div><div class="owner-muted">'+safe(a.owner_response||'')+'</div>'+(a.status==='reschedule_proposed'?'<div class="appointment-proposal-highlight"><strong>O salão propõe outro horário:</strong><p>'+safe(a.proposed_appointment_date||'')+' às '+safe(String(a.proposed_appointment_time||'').slice(0,5))+'</p><div class="owner-actions"><button class="btn" data-customer-proposal-action="accept" data-appointment-id="'+safe(a.id)+'">Aceitar novo horário</button><button class="btn" style="background:#64748b" data-customer-proposal-action="reject" data-appointment-id="'+safe(a.id)+'">Não aceitar</button></div></div>':'')+'</div><strong>'+safe(appointmentStatusLabel(a.status))+'</strong></div>').join(''):'<span class="owner-muted">Ainda não enviaste marcações.</span>';
}
$('ownerAppointments').addEventListener('click',async event=>{
 const b=event.target.closest('[data-appointment-action]');if(!b)return;
 const id=b.getAttribute('data-appointment-id'),status=b.getAttribute('data-appointment-action');b.disabled=true;
 try{const {error}=await supabaseClient.from('appointments').update({status,owner_response:status==='accepted'?'O salão confirmou o horário solicitado.':'O salão não pode aceitar o horário solicitado.'}).eq('id',id).eq('status','pending');if(error)throw error;
 ownerMessage(status==='accepted'?'Marcação aceite. O cliente receberá a confirmação.':'Pedido recusado. O cliente será informado.','success');await loadOwnerDashboard(ownerSession);
 }catch(error){ownerMessage('Não foi possível actualizar: '+(error.message||'erro desconhecido'),'error');b.disabled=false;}
});
$('ownerAppointments').addEventListener('submit',async event=>{
 const form=event.target.closest('[data-appointment-proposal]');if(!form)return;event.preventDefault();
 const id=form.dataset.appointmentProposal,date=form.querySelector('[data-proposal-date]')?.value,time=form.querySelector('[data-proposal-time]')?.value,button=form.querySelector('button[type="submit"]');
 if(!date||!time){ownerMessage('Indica a data e a hora alternativas.','error');return;}
 if(date<new Date().toLocaleDateString('en-CA')){ownerMessage('A data alternativa não pode estar no passado.','error');return;}
 button.disabled=true;
 try{const response='O salão propõe '+date+' às '+time+'. Aguarda a tua resposta.';const {error}=await supabaseClient.from('appointments').update({status:'reschedule_proposed',proposed_appointment_date:date,proposed_appointment_time:time,owner_response:response}).eq('id',id).eq('status','pending');if(error)throw error;
 ownerMessage('Proposta enviada. O cliente poderá aceitar ou recusar o novo horário.','success');await loadOwnerDashboard(ownerSession);
 }catch(error){ownerMessage('Não foi possível enviar a proposta: '+(error.message||'erro desconhecido'),'error');button.disabled=false;}
});
$('customerAppointments').addEventListener('click',async event=>{
 const b=event.target.closest('[data-customer-proposal-action]');if(!b)return;
 const id=b.dataset.appointmentId,action=b.dataset.customerProposalAction;b.disabled=true;
 try{
  const {data:proposal,error:lookupError}=await supabaseClient.from('appointments').select('proposed_appointment_date,proposed_appointment_time').eq('id',id).eq('status','reschedule_proposed').maybeSingle();
  if(lookupError)throw lookupError;
  if(action==='accept'&&!proposal)throw new Error('A proposta já não está disponível. Actualiza as marcações.');
  const update=action==='accept'?{status:'accepted',appointment_date:proposal.proposed_appointment_date,appointment_time:proposal.proposed_appointment_time,proposed_appointment_date:null,proposed_appointment_time:null}:{status:'rejected',proposed_appointment_date:null,proposed_appointment_time:null};
  const {error}=await supabaseClient.from('appointments').update(update).eq('id',id).eq('status','reschedule_proposed');if(error)throw error;
  ownerMessage(action==='accept'?'Novo horário aceite. A marcação ficou confirmada.':'Proposta recusada. A marcação não foi confirmada.','success');await loadOwnerDashboard(ownerSession);
 }catch(error){ownerMessage('Não foi possível responder à proposta: '+(error.message||'erro desconhecido'),'error');b.disabled=false;}
});

// O encerramento da sessão é tratado por um único listener acima, evitando chamadas signOut concorrentes.

function populate(select,items){
 for(const item of items){const option=document.createElement('option');option.value=item.value;option.textContent=item.label;select.appendChild(option);}
}
function uniquePublishedServices(items){
 const seen=new Set();
 return (items||[]).filter(service=>{
  const name=String(service.name||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt').trim();
  const price=service.price_mzn===null||service.price_mzn===undefined?'sem-preco':Number(service.price_mzn).toFixed(2);
  const key=String(service.salon_id||'')+'|'+name+'|'+price;
  if(seen.has(key))return false;
  seen.add(key);return true;
 });
}

function renderFeaturedCategories(){
 const root=$('featuredCategories');if(!root)return;
 const featured=[
  {slug:'manicure',icon:'💅',label:'Manicure'},
  {slug:'pedicure',icon:'🦶',label:'Pedicure'},
  {slug:'lavagem',icon:'🧴',label:'Lavagem'},
  {slug:'trancas',icon:'💇🏾',label:'Tranças'},
  {slug:'corte',icon:'✂️',label:'Corte'},
  {slug:'retoque',icon:'💆🏾',label:'Retoque'}
 ];
 const available=featured.map(item=>({...item,category:(state.categories||[]).find(c=>c.slug===item.slug)})).filter(item=>item.category);
 root.innerHTML=available.length?available.map(item=>'<button type="button" class="featured-category" data-featured-category="'+safe(item.category.id)+'" data-slug="'+item.slug+'" aria-label="Ver salões e profissionais de '+item.label+'"><span class="category-icon" aria-hidden="true">'+item.icon+'</span><span>'+item.label+'</span></button>').join(''):'<div class="empty">As categorias estarão disponíveis em breve.</div>';
}
function normalizeMozPhone(value){
 let digits=String(value||'').replace(/\D/g,'');
 // Aceita formatos locais (8xxxxxxxx), nacionais (08xxxxxxxx),
 // internacionais (+258 8xxxxxxxx) e internacionais com prefixo 00.
 if(digits.startsWith('00'))digits=digits.slice(2);
 if(digits.startsWith('258'))digits=digits.slice(3);
 if(digits.length===10&&digits.startsWith('0'))digits=digits.slice(1);
 if(digits.length===9&&digits.startsWith('8'))digits='258'+digits;
 else if(digits.length===9)digits='';
 if(!/^2588\d{8}$/.test(digits))return '';
 return digits;
}
function salonWhatsAppNumber(salon){
 // Se o WhatsApp estiver inválido, tenta o telefone público como alternativa.
 return normalizeMozPhone(salon?.whatsapp)||normalizeMozPhone(salon?.phone);
}
function mapUrl(salon){
 if(salon.latitude!==null&&salon.latitude!==undefined&&salon.longitude!==null&&salon.longitude!==undefined){
  const lat=Number(salon.latitude),lon=Number(salon.longitude);
  if(!(salon.provider_type==='independent'&&salon.service_mode==='home')&&Number.isFinite(lat)&&Number.isFinite(lon)&&lat>=-90&&lat<=90&&lon>=-180&&lon<=180)return 'https://www.openstreetmap.org/?mlat='+encodeURIComponent(lat)+'&mlon='+encodeURIComponent(lon)+'#map=17/'+encodeURIComponent(lat)+'/'+encodeURIComponent(lon);
 }
 const address=[salon.service_address||salon.address,salon.neighborhood,salon.city,salon.district,salon.province].filter(Boolean).join(', ');
 return address?'https://www.openstreetmap.org/search?query='+encodeURIComponent(address+', Mozambique'):'';
}
function salonSeoPath(salon){
 const slug=String(salon?.name||'').replace(/\s+/g,' ').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,70)||'salao';
 return 'saloes/'+slug+'-'+String(salon.id)+'/';
}

// API explícita para módulos externos; o estado interno permanece encapsulado neste bloco.
window.mozCompareContext={getSalons:()=>state.salons,getServices:()=>state.services,uniquePublishedServices,salonWhatsAppNumber,salonSeoPath};
const FAVORITES_STORAGE_KEY='moz-saloes-favorites-v1';
const favoriteStorageKey=userId=>userId?FAVORITES_STORAGE_KEY+':'+String(userId):FAVORITES_STORAGE_KEY;
function readFavoriteSalonIds(userId=null){
 try{const value=JSON.parse(localStorage.getItem(favoriteStorageKey(userId))||'[]');return new Set(Array.isArray(value)?value.map(String):[]);}catch(error){return new Set();}
}
let favoriteSalonIds=readFavoriteSalonIds();
let showOnlyFavorites=false;
function saveFavoriteSalonIds(userId=ownerSession?.user?.id||null){
 try{localStorage.setItem(favoriteStorageKey(userId),JSON.stringify([...favoriteSalonIds]));}catch(error){console.warn('Não foi possível guardar favoritos neste dispositivo.',error);}
}
function setFavoriteSyncStatus(message){
 const status=$('favoritesSyncStatus');if(status)status.textContent=message;
}
async function syncFavoriteSalonIds(userId){
 if(!userId)return;
 // Separar imediatamente os favoritos da conta dos favoritos anónimos/legados
 // evita mostrar preferências de outra pessoa num dispositivo partilhado.
 favoriteSalonIds=readFavoriteSalonIds(userId);updateFavoritesButton();render();
 setFavoriteSyncStatus('A sincronizar os teus favoritos com a conta…');
 try{
  const {data,error}=await supabaseClient.from('favorites').select('salon_id').eq('customer_id',userId);
  if(error)throw error;
  favoriteSalonIds=new Set((data||[]).map(row=>String(row.salon_id)));
  saveFavoriteSalonIds(userId);
  try{localStorage.removeItem(FAVORITES_STORAGE_KEY);}catch(storageError){}
  updateFavoritesButton();render();
  setFavoriteSyncStatus('Favoritos sincronizados com a tua conta. Estarão disponíveis quando entrares noutro dispositivo.');
 }catch(error){
  console.warn('Não foi possível sincronizar os favoritos:',error);
  setFavoriteSyncStatus('Não foi possível sincronizar agora. Os favoritos desta conta continuam guardados localmente.');
 }
}
function restoreAnonymousFavorites(){
 favoriteSalonIds=readFavoriteSalonIds();updateFavoritesButton();render();
 setFavoriteSyncStatus('Os favoritos ficam guardados neste dispositivo. Entra na conta para os sincronizar.');
}
function updateFavoritesButton(){
 const button=$('showFavoritesBtn');if(!button)return;
 button.setAttribute('aria-pressed',String(showOnlyFavorites));
 button.textContent=(showOnlyFavorites?'♥':'♡')+' Os meus favoritos ('+favoriteSalonIds.size+')';
}
$('showFavoritesBtn').addEventListener('click',()=>{
 showOnlyFavorites=!showOnlyFavorites;updateFavoritesButton();render();
 $('saloes').scrollIntoView({behavior:'smooth',block:'start'});
});
$('results').addEventListener('click',async event=>{
 const button=event.target.closest('[data-favorite-salon]');if(!button)return;
 const id=String(button.dataset.favoriteSalon),userId=ownerSession?.user?.id||null;
 const adding=!favoriteSalonIds.has(id);
 if(adding)favoriteSalonIds.add(id);else favoriteSalonIds.delete(id);
 saveFavoriteSalonIds(userId);updateFavoritesButton();render();
 if(!userId){setFavoriteSyncStatus('Favorito guardado neste dispositivo. Entra na tua conta para o sincronizar.');return;}
 try{
  const result=adding
   ?await supabaseClient.from('favorites').insert({customer_id:userId,salon_id:id})
   :await supabaseClient.from('favorites').delete().eq('customer_id',userId).eq('salon_id',id);
  if(result.error&&!(adding&&result.error.code==='23505'))throw result.error;
  setFavoriteSyncStatus('Favoritos sincronizados com a tua conta.');
 }catch(error){
  console.warn('A alteração do favorito não foi sincronizada:',error);
  setFavoriteSyncStatus('A alteração ficou guardada neste dispositivo, mas ainda não foi sincronizada. Tenta novamente quando houver ligação.');
 }
});
updateFavoritesButton();

let reportSalonId=null;
const salonReportDialog=$('salonReportDialog');
$('results').addEventListener('click',event=>{
 const button=event.target.closest('[data-report-salon]');if(!button)return;
 reportSalonId=String(button.dataset.reportSalon||'');
 $('salonReportForm').reset();$('salonReportMessage').textContent='';
 if(!reportSalonId||!state.salons.some(s=>String(s.id)===reportSalonId))return;
 salonReportDialog.showModal();
});
$('salonReportCancel').addEventListener('click',()=>{salonReportDialog.close();reportSalonId=null;});
$('salonReportForm').addEventListener('submit',async event=>{
 event.preventDefault();
 const salon=state.salons.find(s=>String(s.id)===reportSalonId);
 if(!salon){$('salonReportMessage').textContent='Não foi possível identificar o perfil. Actualiza o directório e tenta novamente.';return;}
 const reason=$('salonReportReason').value,details=$('salonReportDetails').value.trim();
 if(!reason){$('salonReportReason').focus();return;}
 const button=$('salonReportSubmit');button.disabled=true;button.textContent='A enviar…';
 try{
  const {error}=await supabaseClient.from('reports').insert({salon_id:salon.id,reporter_id:ownerSession?.user?.id||null,reason,details:details||null});
  if(error)throw error;
  salonReportDialog.close();reportSalonId=null;
  $('salonReportStatus').textContent='Denúncia enviada em privado. Obrigado por ajudares a manter o directório fiável.';
 }catch(error){  $('salonReportMessage').textContent='Não foi possível enviar a denúncia: '+(error.message||'erro desconhecido');
 }finally{button.disabled=false;button.textContent='Enviar denúncia';}
});
$('results').addEventListener('click',async event=>{
 const share=event.target.closest('[data-share-salon]');if(!share)return;
 const salon=state.salons.find(x=>String(x.id)===String(share.dataset.shareSalon));if(!salon)return;
 const url=new URL(share.dataset.shareUrl,location.href).href;
 const payload={title:salon.name,text:'Conhece '+salon.name+' no MOZ SALÕES.',url};
 try{if(navigator.share)await navigator.share(payload);else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url);share.textContent='Link copiado ✓';}else{const area=document.createElement('textarea');area.value=url;document.body.appendChild(area);area.select();document.execCommand('copy');area.remove();share.textContent='Link copiado ✓';}}
 catch(error){if(error?.name!=='AbortError')share.textContent='Não foi possível partilhar';}
});


const MOZ_RECENT_VIEWS_KEY='moz-saloes-recent-views-v1';
function getRecentViewIds(){try{const ids=JSON.parse(localStorage.getItem(MOZ_RECENT_VIEWS_KEY)||'[]');return Array.isArray(ids)?ids.map(String).slice(0,8):[];}catch(error){return [];}}
function rememberSalonView(id){const ids=getRecentViewIds().filter(x=>x!==String(id));ids.unshift(String(id));try{localStorage.setItem(MOZ_RECENT_VIEWS_KEY,JSON.stringify(ids.slice(0,8)));}catch(error){} }
function renderRecentlyViewed(){
 const section=$('mozRecentlyViewed'),root=$('mozRecentlyViewedList');if(!section||!root)return;
 const ids=getRecentViewIds(),salons=ids.map(id=>state.salons.find(s=>String(s.id)===id)).filter(Boolean);
 section.hidden=!salons.length;
 root.innerHTML=salons.length?salons.map(s=>'<article class="moz-recent-item"><strong>'+safe(s.name)+'</strong><span>'+safe([s.neighborhood,s.city,s.district,s.province].filter(Boolean).join(', ')||'Moçambique')+'</span><a href="'+safe(salonSeoPath(s))+'">Voltar ao perfil →</a></article>').join(''):'<span class="moz-recent-empty">Ainda não visitaste nenhum perfil.</span>';
}
document.addEventListener('click',event=>{const link=event.target.closest('#results a[href^="saloes/"]');if(!link)return;const card=link.closest('[data-salon-id]');const id=card?.dataset.salonId;if(id)rememberSalonView(id);});
$('mozClearRecentlyViewed')?.addEventListener('click',()=>{try{localStorage.removeItem(MOZ_RECENT_VIEWS_KEY);}catch(error){}renderRecentlyViewed();});

function distanceBetweenCoordinates(lat1,lon1,lat2,lon2){
 const toRad=value=>value*Math.PI/180,earthRadiusKm=6371;
 const dLat=toRad(lat2-lat1),dLon=toRad(lon2-lon1);
 const a=Math.sin(dLat/2)**2+Math.cos(toRad(lat1))*Math.cos(toRad(lat2))*Math.sin(dLon/2)**2;
 return 2*earthRadiusKm*Math.atan2(Math.sqrt(a),Math.sqrt(1-a));
}
function render(){
 const term=$('q').value.trim().toLocaleLowerCase('pt');
 const normalizeServiceName=value=>String(value||'').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLocaleLowerCase('pt').trim();
 const selectedSmartService=normalizeServiceName($('smartService')?.value||'');
 const province=$('province').value,district=$('district').value,category=$('category').value,serviceMode=$('serviceMode').value,sort=$('sortPrice').value,maxDuration=$('maxDuration').value===''?null:Number($('maxDuration').value);
 // Agrupar dados uma vez por render evita percorrer todos os serviços, horários e
 // fotografias repetidamente para cada salão (custo anterior próximo de N x M).
 const servicesBySalon=new Map(),hoursBySalon=new Map(),imagesBySalon=new Map(),minPriceBySalon=new Map(),minDurationBySalon=new Map();
 const groupBySalon=(map,rows)=>{for(const row of rows){if(!map.has(row.salon_id))map.set(row.salon_id,[]);map.get(row.salon_id).push(row);}};
 groupBySalon(servicesBySalon,state.services);groupBySalon(hoursBySalon,state.hours);groupBySalon(imagesBySalon,state.images);
 for(const [salonId,rows] of servicesBySalon){
  let min=Number.POSITIVE_INFINITY,minDuration=Number.POSITIVE_INFINITY;
  const termServices=term?rows.filter(row=>normalizeServiceName(row.name).includes(normalizeServiceName(term))):rows;
  const durationRows=selectedSmartService?rows.filter(row=>normalizeServiceName(row.name)===selectedSmartService):(termServices.length?termServices:rows);
  for(const row of rows){
   if(selectedSmartService&&normalizeServiceName(row.name)!==selectedSmartService)continue;
   if(row.price_mzn!==null){const price=Number(row.price_mzn);if(Number.isFinite(price)&&price<min)min=price;}
  }
  for(const row of durationRows){
   if(row.duration_minutes!==null&&row.duration_minutes!==undefined&&row.duration_minutes!==''){const duration=Number(row.duration_minutes);if(Number.isInteger(duration)&&duration>=5&&duration<=1440&&duration<minDuration)minDuration=duration;}
  }
  minPriceBySalon.set(salonId,min);minDurationBySalon.set(salonId,minDuration);
 }
 const sharedNotice=$('sharedSalonNotice');
 if(sharedSalonId){
  const sharedExists=state.salons.some(s=>s.id===sharedSalonId);
  sharedNotice.hidden=false;
  $('sharedSalonNoticeText').textContent=sharedExists?'Estás a ver o salão que foi partilhado contigo.':'Este salão não está disponível ou já não se encontra publicado.';
 }else sharedNotice.hidden=true;
 const filtered=state.salons.filter(s=>{
  const services=uniquePublishedServices(servicesBySalon.get(s.id)||[]);
  const searchable=[s.name,s.description,s.province,s.district,s.municipality,s.city,s.neighborhood,s.address,...services.map(x=>x.name)].join(' ').toLocaleLowerCase('pt');
  const matchesCategory=!category||s.category_id===category||services.some(x=>x.category_id===category);
  const matchesDistrict=!district||s.district===district;
  const matchesMode=!serviceMode||(serviceMode==='home'?s.provider_type==='independent'&&['home','both'].includes(s.service_mode):s.provider_type!=='independent'||['at_location','both'].includes(s.service_mode));
  const budgetServices=selectedSmartService?services.filter(x=>normalizeServiceName(x.name)===selectedSmartService):services;
  const withinBudget=smartMaxPrice===null||budgetServices.some(x=>x.price_mzn!==null&&Number.isFinite(Number(x.price_mzn))&&Number(x.price_mzn)<=smartMaxPrice);
  const termServices=term?services.filter(x=>normalizeServiceName(x.name).includes(normalizeServiceName(term))):services;
  const durationServices=selectedSmartService?services.filter(x=>normalizeServiceName(x.name)===selectedSmartService):(termServices.length?termServices:services);
  const withinDuration=maxDuration===null||durationServices.some(x=>x.duration_minutes!==null&&x.duration_minutes!==undefined&&Number.isInteger(Number(x.duration_minutes))&&Number(x.duration_minutes)>=5&&Number(x.duration_minutes)<=maxDuration);
  return (!sharedSalonId||s.id===sharedSalonId)&&(!showOnlyFavorites||favoriteSalonIds.has(String(s.id)))&&(!term||searchable.includes(term))&&(!province||s.province===province)&&matchesDistrict&&matchesCategory&&matchesMode&&withinBudget&&withinDuration;
 });
 if(sort==='distance'&&nearbyCoordinates){
  const distanceOf=salon=>!(salon.provider_type==='independent'&&salon.service_mode==='home')&&salon.latitude!==null&&salon.latitude!==undefined&&salon.longitude!==null&&salon.longitude!==undefined&&Number.isFinite(Number(salon.latitude))&&Number.isFinite(Number(salon.longitude))?distanceBetweenCoordinates(nearbyCoordinates.latitude,nearbyCoordinates.longitude,Number(salon.latitude),Number(salon.longitude)):Number.POSITIVE_INFINITY;
  filtered.sort((a,b)=>distanceOf(a)-distanceOf(b));
 }else if(sort==='duration-asc')filtered.sort((a,b)=>{const da=minDurationBySalon.get(a.id)??Number.POSITIVE_INFINITY,db=minDurationBySalon.get(b.id)??Number.POSITIVE_INFINITY;if(!Number.isFinite(da))return Number.isFinite(db)?1:0;if(!Number.isFinite(db))return -1;return da-db;});
 else if(sort!=='name')filtered.sort((a,b)=>{const pa=minPriceBySalon.get(a.id)??Number.POSITIVE_INFINITY,pb=minPriceBySalon.get(b.id)??Number.POSITIVE_INFINITY;if(!Number.isFinite(pa))return 1;if(!Number.isFinite(pb))return -1;return sort==='price-asc'?pa-pb:pb-pa;});
 $('count').textContent=filtered.length+' resultado(s) encontrado(s)'+(showOnlyFavorites?' · a mostrar favoritos guardados neste dispositivo':'')+(sort==='distance'&&nearbyCoordinates?' · ordenados por proximidade':sort==='duration-asc'?' · menor duração primeiro':'');
 if(!filtered.length){
  $('results').innerHTML='<div class="empty"><strong>Ainda não existem salões ou profissionais publicados com estes filtros.</strong><br><span class="muted">Os registos serão apresentados aqui depois de aprovados.</span></div>';return;
 }
 $('results').innerHTML=filtered.map(s=>{
  const services=servicesBySalon.get(s.id)||[];
  const promoMarkup=state.promotions.filter(p=>p.salon_id===s.id).map(p=>{
   const start=new Date(p.starts_at).getTime(),end=new Date(p.ends_at).getTime(),now=Date.now(),progress=Math.max(0,Math.min(100,((now-start)/Math.max(1,end-start))*100)),left=Math.max(0,end-now),days=Math.floor(left/86400000),hours=Math.floor((left%86400000)/3600000);
   const offer=Number(p.discount_value)>0?(p.discount_type==='percentage'?Number(p.discount_value)+'% de desconto':'Preço especial: '+Number(p.discount_value).toLocaleString('pt-MZ')+' MT'):'Oferta especial';
   const code=p.promo_code?'<div class="public-promo-code">Código: <strong>'+safe(p.promo_code)+'</strong><button type="button" data-promo-copy="'+safe(p.id)+'" data-code="'+safe(p.promo_code)+'">Copiar código</button></div>':'';
   const wa=salonWhatsAppNumber(s)?'<a href="https://wa.me/'+salonWhatsAppNumber(s)+'?text='+encodeURIComponent('Olá! Vi a promoção '+p.name+' no MOZ SALÕES e gostaria de aproveitar.')+'" target="_blank" rel="noopener noreferrer" data-promotion-whatsapp="'+safe(p.id)+'">WhatsApp</a>':'';
   return '<section class="public-promo"><div class="public-promo-head"><span>✦ PROMOÇÃO ACTIVA</span><strong>'+safe(offer)+'</strong></div><h4>'+safe(p.name)+'</h4><p>'+safe(p.promo_text||p.description||'')+'</p>'+code+(p.terms?'<small>Condições: '+safe(p.terms)+'</small>':'')+'<div class="public-promo-progress"><div><span>Termina em '+days+' dia(s) e '+hours+' hora(s)</span><strong>Tempo decorrido '+Math.round(progress)+'%</strong></div><span class="public-promo-track"><i style="width:'+progress.toFixed(1)+'%"></i></span><small>De '+safe(new Date(p.starts_at).toLocaleDateString('pt-MZ'))+' até '+safe(new Date(p.ends_at).toLocaleDateString('pt-MZ'))+'</small></div><div class="public-promo-actions">'+wa+'<button type="button" data-book-salon="'+safe(s.id)+'" data-promotion-booking="'+safe(p.id)+'" data-promotion-service="'+safe(p.service_id||'')+'">Marcar com esta oferta</button></div></section>';
  }).join('');
  const serviceLines=services.length?services.map(x=>'<div class="service-line"><span><strong>'+safe(x.name)+'</strong>'+(x.duration_minutes?'<small class="service-duration"> · '+safe(formatServiceDuration(x.duration_minutes))+'</small>':'<small class="service-duration"> · duração por confirmar</small>')+(x.procedure_details?.description?'<small class="service-description">'+safe(x.procedure_details.description)+'</small>':'')+'<a class="service-detail-link" href="./procedimento.html?id='+encodeURIComponent(x.id)+'">Ver ficha completa →</a></span><strong>'+(x.price_mzn!==null&&Number.isFinite(Number(x.price_mzn))?(x.price_type==='from'?'Desde ':'')+Number(x.price_mzn).toLocaleString('pt-MZ')+' MT':x.price_type==='variable'?'Preço variável':'Preço sob consulta')+'</strong></div>').join(''):'<div class="muted">Serviços ainda não publicados.</div>';
  const prices=services.filter(x=>x.price_mzn!==null).map(x=>Number(x.price_mzn)).filter(Number.isFinite);
  const price=prices.length?'A partir de '+Math.min(...prices).toLocaleString('pt-MZ')+' MT':'Preços sob consulta';
  const place=[s.neighborhood,s.city,s.district,s.province].filter(Boolean).join(', ');
  const hasSalonCoordinates=!(s.provider_type==='independent'&&s.service_mode==='home')&&s.latitude!==null&&s.latitude!==undefined&&s.longitude!==null&&s.longitude!==undefined&&Number.isFinite(Number(s.latitude))&&Number.isFinite(Number(s.longitude));
  const distanceKm=nearbyCoordinates&&hasSalonCoordinates?distanceBetweenCoordinates(nearbyCoordinates.latitude,nearbyCoordinates.longitude,Number(s.latitude),Number(s.longitude)):null;
  const distanceLabel=distanceKm===null?'':distanceKm<1?Math.round(distanceKm*1000)+' m de ti':distanceKm.toFixed(1).replace('.',',')+' km de ti';
  const providerLabel=s.provider_type==='independent'?'Profissional independente':'Salão';
  const serviceModeLabel=s.provider_type==='independent'?({at_location:'Atende no próprio local',home:'Atende ao domicílio',both:'Atende no próprio local e ao domicílio'}[s.service_mode]||'Atendimento por marcação'):'Estabelecimento';
  const servicePlace=s.provider_type==='independent'?(s.service_mode==='home'?'Zonas de atendimento: '+(s.service_areas||place):s.service_mode==='both'?'Local: '+(s.service_address||place)+' · Domicílio: '+(s.service_areas||'consultar'):'Local de atendimento: '+(s.service_address||place)):(s.service_areas?'Atendimento: '+s.service_areas:place);
  const profileExtras=[(s.experience_years!==null&&s.experience_years!==undefined?Number(s.experience_years)+' anos de experiência':''),(s.specialties||[]).join(' · '),(s.languages||[]).length?'Idiomas: '+s.languages.join(', '):'',s.certificates?'Formação: '+s.certificates:''].filter(Boolean).join(' · ');
  const salonHours=(hoursBySalon.get(s.id)||[]).slice().sort((a,b)=>a.weekday-b.weekday);const hoursText=salonHours.length?'Horário: '+salonHours.map(h=>['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'][h.weekday]+' '+(h.closed?'folga':String(h.opens_at).slice(0,5)+'–'+String(h.closes_at).slice(0,5))).join(' · '):'';
  const galleryRows=(imagesBySalon.get(s.id)||[]).filter(x=>x.image_path);
  // No directório público carregamos apenas a fotografia de capa. O álbum completo
  // continua disponível no perfil do salão; evita descarregar imagens secundárias
  // de dezenas de resultados antes de o visitante abrir um perfil.
  const extraGallery='';
  const phone=salonWhatsAppNumber(s);
  const whatsapp=phone?'<a class="whatsapp" href="https://wa.me/'+phone+'?text='+encodeURIComponent('Olá! Encontrei o vosso perfil no MOZ SALÕES e gostaria de obter mais informações.')+'" target="_blank" rel="noopener noreferrer">WhatsApp</a>':'';
  const call=normalizeMozPhone(s.phone)?'<a href="tel:+'+normalizeMozPhone(s.phone)+'">Ligar</a>':'';
  const map=mapUrl(s);
  const mapLink=map?'<a href="'+safe(map)+'" target="_blank" rel="noopener noreferrer">Ver no mapa</a>':'';
  const profileUrl=salonSeoPath(s),photo=salonPhoto(s),isFavorite=favoriteSalonIds.has(String(s.id));
  const visitLabel=s.provider_type==='independent'&&s.service_mode==='home'?'Ver perfil profissional':'Visitar salão';
  const locationLabel=s.provider_type==='independent'&&s.service_mode==='home'?'Zona de atendimento':'Localização';
  const galleryCount=galleryRows.length;
  const galleryMarkup=extraGallery?'<div class="salon-card-gallery" aria-label="Mais fotografias">'+extraGallery+'</div>':'';
  const socialMarkup=salonSocialLinksMarkup(s);
  const brand=salonBrandStyle(s);
  return '<article class="card salon-card'+brand.className+'" data-salon-id="'+safe(s.id)+'" style="'+safe(brand.style)+'"><div class="salon-visual"><img src="'+safe(photo.src)+'" alt="'+safe(photo.label+' — '+s.name)+'" loading="lazy" data-salon-photo="'+safe(s.id)+'"><span>'+safe(photo.label)+(galleryCount>1?' · álbum no perfil':'')+'</span></div><div class="salon-card-kicker"><span class="pill">'+safe(providerLabel)+'</span><span class="pill">'+safe(serviceModeLabel)+'</span></div><h3>'+safe(s.name)+'</h3><div class="salon-card-location">📍 <span>'+safe(place||'Moçambique')+(distanceLabel?' · '+distanceLabel:'')+'</span></div><p class="salon-card-summary">'+safe(s.description||(s.provider_type==='independent'?'Profissional de beleza independente. Consulta os serviços disponíveis.':'Salão de beleza. Consulta os serviços disponíveis.'))+'</p><p class="muted"><strong>'+safe(locationLabel)+':</strong> '+safe(servicePlace||place||'A confirmar com o profissional')+'</p>'+(profileExtras?'<p class="muted">'+safe(profileExtras)+'</p>':'')+(hoursText?'<p class="muted">'+safe(hoursText)+'</p>':'')+socialMarkup+galleryMarkup+promoMarkup+'<div class="service-list"><strong class="service-heading">Serviços e preços</strong>'+serviceLines+'</div><p class="price">'+safe(price)+'</p><div class="salon-card-actions"><a class="primary" href="'+safe(profileUrl)+'" aria-label="'+safe(visitLabel)+' '+safe(s.name)+'">'+safe(visitLabel)+' →</a>'+(mapLink||'')+whatsapp+call+'<button type="button" data-share-salon="'+safe(s.id)+'" data-share-url="'+safe(profileUrl)+'">Partilhar perfil</button><button type="button" data-favorite-salon="'+safe(s.id)+'" aria-pressed="'+String(isFavorite)+'">'+(isFavorite?'♥ Nos favoritos':'♡ Favorito')+'</button><button type="button" data-report-salon="'+safe(s.id)+'">Denunciar perfil</button><button type="button" data-compare-salon="'+safe(s.id)+'" aria-pressed="false">＋ Comparar</button><button type="button" class="primary" data-book-salon="'+safe(s.id)+'">Marcar atendimento</button></div></article>';
 }).join('');
 recordPromotionViews();
 renderRecentlyViewed();
}

async function queryDirectoryWithRetry(makeQuery,label){
 let lastError=null;
 for(let attempt=0;attempt<3;attempt++){
  try{
   const result=await makeQuery();
   if(!result.error)return result;
   lastError=result.error;
   const status=Number(result.error.status||result.status||0);
   const message=String(result.error.message||'').toLowerCase();
   const transient=status===0||status===408||status===429||status>=500||message.includes('abort')||message.includes('fetch')||message.includes('network')||message.includes('timeout');
   if(!transient)throw result.error;
  }catch(error){
   lastError=error;
   const message=String(error?.message||error||'').toLowerCase();
   const transient=error?.name==='AbortError'||error?.name==='TypeError'||message.includes('abort')||message.includes('fetch')||message.includes('network')||message.includes('timeout');
   if(!transient)throw error;
  }
  if(attempt<2)await new Promise(resolve=>setTimeout(resolve,700*Math.pow(2,attempt)));
 }
 throw new Error('Não foi possível carregar '+label+' depois de 3 tentativas. '+(lastError?.message||'Verifica a ligação à Internet.'));
}
let directoryRecoveryAttempts=0;
let directoryRecoveryTimer=null;
let directoryInitPromise=null;
let directoryLoaded=false;
let directoryRefreshQueued=false;
function init(force=false){
 if(directoryInitPromise){if(force)directoryRefreshQueued=true;return directoryInitPromise;}
 if(directoryLoaded&&!force)return Promise.resolve();
 directoryInitPromise=initDirectory().finally(()=>{
  directoryInitPromise=null;
  if(directoryRefreshQueued){directoryRefreshQueued=false;init(true);}
 });
 return directoryInitPromise;
}
async function initDirectory(){
 try{
  const [categoriesResult,salonsResult,servicesResult,imagesResult,hoursResult]=await Promise.all([
   queryDirectoryWithRetry(()=>supabaseClient.from('categories').select('id,name,slug,sort_order').eq('active',true).order('sort_order',{ascending:true}),'as categorias'),
   queryDirectoryWithRetry(()=>supabaseClient.from('salons').select('id,name,description,category_id,phone,whatsapp,province,district,municipality,city,neighborhood,address,latitude,longitude,provider_type,service_mode,service_address,service_areas,experience_years,specialties,languages,certificates,brand_primary,brand_secondary,brand_accent,brand_surface,brand_style,brand_layout').eq('status','active').order('name',{ascending:true}),'os salões'),
   queryDirectoryWithRetry(()=>supabaseClient.from('services').select('id,salon_id,category_id,name,price_mzn,price_type,duration_minutes,procedure_details').eq('active',true),'os serviços'),
   queryDirectoryWithRetry(()=>supabaseClient.from('salon_images').select('salon_id,image_path,caption,sort_order').order('sort_order',{ascending:true}),'as fotografias'),
   queryDirectoryWithRetry(()=>supabaseClient.from('salon_hours').select('salon_id,weekday,opens_at,closes_at,closed'),'os horários')
  ]);
  for(const result of [categoriesResult,salonsResult,servicesResult,imagesResult,hoursResult])if(result.error)throw result.error;
  state.categories=categoriesResult.data||[];state.salons=salonsResult.data||[];await loadSalonSocialLinks(state.salons);state.services=servicesResult.data||[];state.images=imagesResult.data||[];state.hours=hoursResult.data||[];
  state.promotions=[];
  try{const now=new Date().toISOString();const pr=await supabaseClient.from('promotions').select('id,salon_id,service_id,name,promo_text,description,promo_code,discount_type,discount_value,starts_at,ends_at,active,terms').not('salon_id','is',null).eq('active',true).lte('starts_at',now).gt('ends_at',now).order('ends_at',{ascending:true});if(pr.error)throw pr.error;state.promotions=pr.data||[];}catch(promoError){console.warn('Promoções públicas indisponíveis:',promoError.message);}
  renderFeaturedCategories();
  const selectedCategory=$('category').value,selectedProvince=$('province').value,selectedDistrict=$('district').value;
  $('category').innerHTML='<option value="">Todas as categorias</option>';
  $('province').innerHTML='<option value="">Todas as províncias</option>';
  $('district').innerHTML='<option value="">Todos os distritos</option>';
  $('smartService').innerHTML='<option value="">Todos os serviços</option>';$('smartDistrict').innerHTML='<option value="">Todos os distritos</option>';
  $('smartProvince').innerHTML='<option value="">Todas as províncias</option>';
  populate($('category'),state.categories.map(x=>({value:x.id,label:x.name})));
  const provinces=['Cabo Delgado','Gaza','Inhambane','Manica','Maputo','Maputo Cidade','Nampula','Niassa','Sofala','Tete','Zambézia'];
  populate($('province'),provinces.map(x=>({value:x,label:x})));
  const districts=[...new Set(state.salons.map(x=>String(x.district||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt'));
  populate($('district'),districts.map(x=>({value:x,label:x})));
  const smartServices=[...new Set(uniquePublishedServices(state.services).map(x=>String(x.name||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt'));
  populate($('smartService'),smartServices.map(x=>({value:x,label:x})));
  populate($('smartDistrict'),districts.map(x=>({value:x,label:x})));
  populate($('smartProvince'),provinces.map(x=>({value:x,label:x})));
  $('compareService').innerHTML='<option value="">Escolhe um serviço</option>';
  $('compareProvince').innerHTML='<option value="">Todas as províncias</option>';
  const compareServices=[...new Map(state.services.map(x=>[String(x.name||'').trim().toLocaleLowerCase('pt'),String(x.name||'').trim()]).filter(x=>x[1])).values()].sort((a,b)=>a.localeCompare(b,'pt'));
  populate($('compareService'),compareServices.map(x=>({value:x,label:x})));
  populate($('compareProvince'),provinces.map(x=>({value:x,label:x})));
  if(state.categories.some(x=>x.id===selectedCategory))$('category').value=selectedCategory;
  if(provinces.includes(selectedProvince))$('province').value=selectedProvince;
  if(districts.includes(selectedDistrict))$('district').value=selectedDistrict;
  const quickParams=new URLSearchParams(window.location.search);
  const quickTerm=quickParams.get('servico');
  const quickProvince=quickParams.get('provincia');
  const quickDistrict=quickParams.get('bairro');
  const quickMode=quickParams.get('modo');
  const quickBudget=quickParams.get('orcamento');
  if(quickTerm){$('q').value=quickTerm;$('sortPrice').value='price-asc';}
  if(provinces.includes(quickProvince))$('province').value=quickProvince;
  if(districts.includes(quickDistrict))$('district').value=quickDistrict;else if(quickDistrict&&quickTerm)$('q').value=quickTerm+' '+quickDistrict;
  if(['home','at_location'].includes(quickMode))$('serviceMode').value=quickMode;
  if(quickBudget!==null&&quickBudget!==''&&Number.isFinite(Number(quickBudget))&&Number(quickBudget)>=0){smartMaxPrice=Number(quickBudget);$('smartBudget').value=quickBudget;}
  clearTimeout(directoryRecoveryTimer);directoryRecoveryAttempts=0;directoryLoaded=true;
  $('dot').className='dot ok';$('status').textContent='Ligação ao Supabase estabelecida';$('detail').textContent='Dados carregados com sucesso.';$('retryConnection').hidden=true;
  render();
  window.mozDirectoryReady=true;
  document.dispatchEvent(new Event('moz-directory-ready'));
  connectPublicRealtime();
 }catch(error){
  directoryLoaded=false;
  const message=String(error?.message||error||'').toLowerCase();
  const httpStatus=Number(error?.status||error?.code||0);
  const quotaRestricted=httpStatus===402||message.includes('402')||message.includes('exceed_cached_egress_quota')||message.includes('all services restricted')||message.includes('project is temporarily restricted');
  const transient=!quotaRestricted&&(error?.name==='AbortError'||error?.name==='TypeError'||message.includes('abort')||message.includes('fetch')||message.includes('network')||message.includes('timeout')||message.includes('3 tentativas')||message.includes('failed to fetch')||message.includes('load failed'));
  if(quotaRestricted){
   // HTTP 402 é uma restrição de quota do projecto, não uma falha de rede.
   // Não repetir pedidos: isso não desbloqueia o Supabase e pode agravar o consumo.
   $('dot').className='dot err';
   $('status').textContent='Base de dados temporariamente restringida';
   $('detail').textContent='O Supabase recusou o acesso público por limite de utilização (HTTP 402). Os dados continuam guardados; a ligação será testada novamente quando o serviço voltar a permitir pedidos.';
   $('count').textContent='Directório temporariamente indisponível por limite do serviço';
   $('results').innerHTML='<div class="empty">O MOZ SALÕES não consegue consultar a base de dados neste momento porque o serviço de dados aplicou uma restrição de utilização. Os registos não foram apagados. Tenta novamente mais tarde.</div>';
   $('retryConnection').hidden=false;
  }else if(transient){
   $('dot').className='dot';$('status').textContent='A restabelecer a ligação automaticamente…';
   $('detail').textContent='A ligação teve uma interrupção temporária. Não precisas de recarregar a página.';
   $('count').textContent='A recuperar a ligação ao directório…';
   $('retryConnection').hidden=false;
   const delay=Math.min(30000,2000*Math.pow(2,Math.min(directoryRecoveryAttempts,4)));
   directoryRecoveryAttempts++;
   clearTimeout(directoryRecoveryTimer);
   directoryRecoveryTimer=setTimeout(()=>init(),delay);
  }else{
   $('dot').className='dot err';$('status').textContent='Não foi possível carregar o directório';$('detail').textContent=error.message||'Erro de ligação';
   $('count').textContent='A ligação precisa de ser verificada';
   $('results').innerHTML='<div class="empty">O directório não conseguiu carregar os dados. Verifica a ligação e tenta novamente.</div>';$('retryConnection').hidden=false;
  }
 }
}
$('retryConnection').addEventListener('click',()=>{ clearTimeout(directoryRecoveryTimer);directoryRecoveryAttempts=0;directoryLoaded=false;$('retryConnection').hidden=true;$('dot').className='dot';$('status').textContent='A tentar ligar novamente…';$('detail').textContent='';$('count').textContent='A carregar directório…';$('results').innerHTML='<div class="empty">A carregar salões…</div>';init(true);});
$('searchArea').addEventListener('click',event=>{
 const quick=event.target.closest('[data-quick-search]');
 if(quick){
  smartMaxPrice=null;$('smartBudget').value='';$('smartService').value='';$('smartProvince').value='';$('smartDistrict').value='';$('smartMode').value='';
  $('q').value=quick.dataset.quickSearch;
  $('province').value='';
  $('district').value='';
  $('category').value='';
  $('serviceMode').value='';
  $('maxDuration').value='';
  render();
  $('saloes').scrollIntoView({behavior:'smooth',block:'start'});
 }
});
$('clearDirectoryFilters').addEventListener('click',()=>{
 smartMaxPrice=null;$('smartBudget').value='';$('smartService').value='';$('smartProvince').value='';$('smartDistrict').value='';$('smartMode').value='';
 $('q').value='';
 $('province').value='';
 $('district').value='';
 $('category').value='';
 $('serviceMode').value='';
 $('maxDuration').value='';
 $('sortPrice').value='name';
 render();
 $('q').focus();
});
function normalizeCompareText(value){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt').trim();}
$('priceCompareForm').addEventListener('submit',event=>{
 event.preventDefault();
 const selected=normalizeCompareText($('compareService').value),province=$('compareProvince').value,root=$('priceCompareResults');
 if(!selected){root.innerHTML='<div class="empty">Escolhe primeiro o serviço que pretendes comparar.</div>';return;}
 const matches=uniquePublishedServices(state.services.filter(service=>normalizeCompareText(service.name)===selected&&service.price_mzn!==null&&Number.isFinite(Number(service.price_mzn)))).map(service=>({service,salon:state.salons.find(s=>s.id===service.salon_id)})).filter(item=>item.salon&&(!province||item.salon.province===province)).sort((a,b)=>Number(a.service.price_mzn)-Number(b.service.price_mzn));
 if(!matches.length){root.innerHTML='<div class="empty">Ainda não existem preços publicados para este serviço'+(province?' nesta província':'')+'. Podes experimentar outra província ou outro serviço.</div>';return;}
 root.innerHTML=matches.slice(0,15).map((item,index)=>'<div class="compare-row"><div><strong>'+safe(item.salon.name)+'</strong><div class="compare-place">'+safe([item.salon.neighborhood,item.salon.district,item.salon.province].filter(Boolean).join(', ')||'Moçambique')+' · '+(item.salon.provider_type==='independent'?'Profissional independente':'Salão')+'</div><a href="'+safe(salonSeoPath(item.salon))+'">Ver perfil</a></div><div class="compare-price">'+Number(item.service.price_mzn).toLocaleString('pt-MZ')+' MT</div></div>').join('')+'<p class="muted">A mostrar '+Math.min(matches.length,15)+' de '+matches.length+' opção(ões), ordenadas do menor para o maior preço.</p>';
});
$('smartChoiceReset').addEventListener('click',()=>{
 smartMaxPrice=null;$('smartService').value='';$('smartProvince').value='';$('smartDistrict').value='';$('smartMode').value='';$('smartBudget').value='';
 $('q').value='';$('province').value='';$('district').value='';$('category').value='';$('serviceMode').value='';$('maxDuration').value='';$('sortPrice').value='name';
 render();$('smartChoiceNote').textContent='As respostas foram limpas. Podes começar uma nova pesquisa.';
});
$('smartMatchForm').addEventListener('submit',event=>{
 event.preventDefault();
 const budget=$('smartBudget').value.trim();
 smartMaxPrice=budget===''?null:Number(budget);
 if(smartMaxPrice!==null&&(!Number.isFinite(smartMaxPrice)||smartMaxPrice<0)){smartMaxPrice=null;$('smartBudget').focus();return;}
 $('q').value=$('smartService').value;$('category').value='';$('province').value=$('smartProvince').value;$('district').value=$('smartDistrict').value;$('serviceMode').value=$('smartMode').value;$('sortPrice').value=smartMaxPrice===null?'name':'price-asc';
 showOnlyFavorites=false;updateFavoritesButton();render();
 $('saloes').scrollIntoView({behavior:'smooth',block:'start'});
});
$('searchBtn').addEventListener('click',render);
$('findNearbyBtn').addEventListener('click',()=>{
 const status=$('nearbyStatus'),button=$('findNearbyBtn'),sortControl=$('sortPrice');
 if(!navigator.geolocation){status.textContent='Este dispositivo ou navegador não disponibiliza localização. Podes continuar a pesquisar por província e bairro.';return;}
 button.disabled=true;status.textContent='A obter a tua localização…';
 navigator.geolocation.getCurrentPosition(position=>{
  nearbyCoordinates={latitude:position.coords.latitude,longitude:position.coords.longitude};
  sortControl.querySelector('option[value="distance"]').disabled=false;sortControl.value='distance';
  button.setAttribute('aria-pressed','true');button.textContent='✓ A ordenar por proximidade';button.disabled=false;
  status.textContent='Localização usada apenas neste dispositivo para ordenar os salões com coordenadas publicadas. Não guardamos a tua posição.';
  render();$('saloes').scrollIntoView({behavior:'smooth',block:'start'});
 },error=>{
  button.disabled=false;button.setAttribute('aria-pressed','false');
  status.textContent=error.code===1?'A localização não foi autorizada. Podes pesquisar normalmente por província, distrito ou bairro.':'Não foi possível obter a localização. Verifica as definições do dispositivo e tenta novamente.';
 },{enableHighAccuracy:false,timeout:10000,maximumAge:300000});
});
let directorySearchTimer=null;
$('q').addEventListener('input',()=>{
 clearTimeout(directorySearchTimer);
 directorySearchTimer=setTimeout(render,140);
});
$('province').addEventListener('change',render);
$('district').addEventListener('change',render);
$('category').addEventListener('change',render);
$('serviceMode').addEventListener('change',render);
$('maxDuration').addEventListener('change',render);
$('featuredCategories').addEventListener('click',event=>{
 const button=event.target.closest('[data-featured-category]');if(!button)return;
 $('category').value=button.dataset.featuredCategory;
 render();
 $('saloes').scrollIntoView({behavior:'smooth',block:'start'});
});
$('sortPrice').addEventListener('change',render);
$('showAllSalonsBtn').addEventListener('click',()=>{
 const url=new URL(window.location.href);url.searchParams.delete('salao');
 history.replaceState(null,'',url.pathname+url.search+url.hash);sharedSalonId=null;
 $('q').value='';$('province').value='';$('category').value='';render();
 $('saloes').scrollIntoView({behavior:'smooth',block:'start'});
});
function ownerShareUrl(){
 const salonId=$('ownerShareSalon').value;
 const salon=ownerProfilesCache.find(s=>s.id===salonId&&s.status==='active');
 if(!salon)return null;
 const url=new URL(salonSeoPath(salon),'https://moz-saloes.github.io/MOZ-SALOES/');
 return {url:url.toString(),name:salon.name,salon};
}
async function copyOwnerShareUrl(value){
 if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(value);return;}
 const field=document.createElement('textarea');field.value=value;field.style.position='fixed';field.style.opacity='0';document.body.appendChild(field);field.select();
 const copied=document.execCommand('copy');field.remove();if(!copied)throw new Error('O navegador não permitiu copiar automaticamente.');
}
$('ownerCopyLinkBtn').addEventListener('click',async()=>{
 const item=ownerShareUrl();if(!item)return;const button=$('ownerCopyLinkBtn');button.disabled=true;
 try{await copyOwnerShareUrl(item.url);$('ownerShareMessage').textContent='Link de '+item.name+' copiado. Já podes enviá-lo ao cliente.';}
 catch(error){$('ownerShareMessage').textContent='Não foi possível copiar automaticamente. Link: '+item.url;}
 finally{button.disabled=false;}
});
$('ownerShareLinkBtn').addEventListener('click',async()=>{
 const item=ownerShareUrl();if(!item)return;const button=$('ownerShareLinkBtn');button.disabled=true;
 try{if(navigator.share){await navigator.share({title:'MOZ SALÕES — '+item.name,text:'Consulta o perfil de '+item.name+' no MOZ SALÕES:',url:item.url});$('ownerShareMessage').textContent='Partilha preparada para '+item.name+'.';}
 else{await copyOwnerShareUrl(item.url);$('ownerShareMessage').textContent='Este navegador não disponibiliza partilha directa. O link foi copiado.';}}
 catch(error){if(error?.name!=='AbortError')$('ownerShareMessage').textContent='Não foi possível abrir a partilha. Podes usar «Copiar link».';}
 finally{button.disabled=false;}
});
function ownerMarketingText(item){
 const salon=item.salon,place=[salon.neighborhood,salon.district,salon.province].filter(Boolean).join(', ');
 const description=String(salon.description||'').trim();
 return '✨ Conhece '+item.name+' no MOZ SALÕES!\n'+(description?description+'\n':'')+(place?'📍 '+place+'\n':'')+'Consulta os serviços e preços e entra em contacto directamente: '+item.url+'\n\nMOZ SALÕES 🇲🇿 — encontra beleza perto de ti.';
}
function printOwnerSalonFlyer(){
 const item=ownerShareUrl();if(!item){$('ownerGrowthStatus').textContent='Selecciona primeiro um salão publicado.';return;}
 const salon=item.salon,services=state.services.filter(x=>x.salon_id===salon.id);
 const place=[salon.neighborhood,salon.district,salon.province].filter(Boolean).join(', ');
 const rows=services.length?services.map(x=>'<li><span>'+safe(x.name)+'</span><strong>'+(x.price_mzn!==null&&Number.isFinite(Number(x.price_mzn))?Number(x.price_mzn).toLocaleString('pt-MZ')+' MT':'Sob consulta')+'</strong></li>').join(''):'<li>Contacta-nos para conhecer os serviços.</li>';
 const phone=normalizeMozPhone(salon.whatsapp)||normalizeMozPhone(salon.phone),photo=salonPhoto(salon);
 const w=window.open('','_blank');if(!w){$('ownerGrowthStatus').textContent='Permite janelas de pop-up para criar o cartaz.';return;}
 const html='<!doctype html><html lang="pt"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+safe(salon.name)+' — MOZ SALÕES</title><style>*{box-sizing:border-box}body{margin:0;padding:28px;background:#edf3fb;font-family:Arial,sans-serif;color:#17233b}.poster{max-width:760px;margin:auto;background:#fff;border:8px solid #102b63;border-radius:24px;overflow:hidden;box-shadow:0 12px 35px #102b6320}.top{padding:34px;background:linear-gradient(125deg,#102b63,#1761b1);color:#fff}.brand{font-weight:900;letter-spacing:2px;font-size:15px;color:#bcdcff}.top h1{font-size:38px;margin:18px 0 8px}.top p{font-size:17px;line-height:1.5;color:#e1efff}.hero-photo{display:block;width:100%;max-height:300px;object-fit:cover;border-radius:15px;margin-top:20px}.body{padding:28px 34px}.place{font-size:17px;color:#24558e;font-weight:bold}.body h2{color:#102b63;margin:24px 0 10px}.services{list-style:none;padding:0;margin:0}.services li{display:flex;justify-content:space-between;gap:16px;padding:12px 0;border-bottom:1px solid #e2e8f0}.contact{margin-top:24px;padding:18px;border-radius:14px;background:#edf5ff;line-height:1.7}.url{overflow-wrap:anywhere;font-weight:bold;color:#145ca8}.foot{padding:18px 34px;background:#f5f8fc;color:#64748b;font-size:13px}@media print{body{padding:0;background:#fff}.poster{border-radius:0;box-shadow:none;max-width:none;min-height:96vh}button{display:none}}</style></head><body><article class="poster"><header class="top"><div class="brand">MOZ SALÕES 🇲🇿</div><h1>'+safe(salon.name)+'</h1><p>'+safe(salon.description||'Descobre os nossos serviços de beleza e marca o teu atendimento.')+'</p><img class="hero-photo" src="'+safe(photo.src)+'" alt="Fotografia de '+safe(salon.name)+'"></header><main class="body"><div class="place">📍 '+safe(place||'Moçambique')+'</div><h2>Serviços e preços</h2><ul class="services">'+rows+'</ul><div class="contact"><strong>Encontra-nos no MOZ SALÕES</strong><br>'+ (phone?'WhatsApp / Telefone: +'+phone+'<br>':'') +'<span class="url">'+safe(item.url)+'</span><br>Abre o link para consultar o perfil e pedir atendimento.</div></main><footer class="foot">MOZ SALÕES — Directório digital de salões e profissionais de beleza de Moçambique.</footer></article><script>window.addEventListener("load",()=>setTimeout(()=>window.print(),300));<\/script></body></html>';
 w.document.open();w.document.write(html);w.document.close();$('ownerGrowthStatus').textContent='Cartaz preparado. Na janela de impressão escolhe «Guardar como PDF» ou imprime em papel.';
}
$('ownerGrowthPrintFlyer').addEventListener('click',printOwnerSalonFlyer);
$('ownerGrowthQr').addEventListener('click',()=>{const item=ownerShareUrl();if(!item){$('ownerGrowthStatus').textContent='Selecciona primeiro um salão publicado.';return;}window.location.href='./gerador-qr.html?url='+encodeURIComponent(item.url);});
function updateOwnerProfileShowcase(item){
 const root=$('ownerProfileShowcaseCard'),open=$('ownerProfilePreviewOpen');
 if(!root||!open)return;
 if(!item){
  root.innerHTML='<div class="owner-profile-showcase-empty">Selecciona um salão publicado para ver a pré-visualização.</div>';
  open.href='#';open.setAttribute('aria-disabled','true');return;
 }
 const salon=item.salon,photo=salonPhoto(salon),services=(state.services||[]).filter(x=>x.salon_id===salon.id).slice(0,4);
 const place=[salon.neighborhood,salon.district,salon.province].filter(Boolean).join(', ');
 const mode=salon.provider_type==='independent'?({at_location:'Atendimento no próprio local',home:'Atendimento ao domicílio',both:'No local e ao domicílio'}[salon.service_mode]||'Profissional independente'):'Salão de beleza';
 const specialties=Array.isArray(salon.specialties)?salon.specialties.slice(0,4):[];
 const priceText=service=>service.price_mzn!==null&&service.price_mzn!==undefined&&Number.isFinite(Number(service.price_mzn))?Number(service.price_mzn).toLocaleString('pt-MZ')+' MT':'Sob consulta';
 root.innerHTML='<img class="owner-profile-showcase-photo" src="'+safe(photo.src)+'" alt="'+safe(photo.label||'Fotografia do perfil')+'" loading="lazy"><div class="owner-profile-showcase-copy"><div class="owner-profile-showcase-tags"><span>'+safe(mode)+'</span>'+(salon.experience_years!==null&&salon.experience_years!==undefined?'<span>'+safe(String(salon.experience_years))+' anos de experiência</span>':'')+'</div><h5>'+safe(salon.name)+'</h5><p class="owner-profile-showcase-meta">📍 '+safe(place||'Localização por completar')+'</p><p class="owner-profile-showcase-description">'+safe(salon.description||'Adiciona uma descrição para explicar aos clientes o que torna o teu espaço especial.')+'</p>'+(specialties.length?'<div class="owner-profile-showcase-tags">'+specialties.map(x=>'<span>'+safe(x)+'</span>').join('')+'</div>':'')+(services.length?'<div class="owner-profile-showcase-services"><strong>Serviços em destaque</strong><ul>'+services.map(x=>'<li>'+safe(x.name)+' — '+safe(priceText(x))+'</li>').join('')+'</ul></div>':'<p class="owner-profile-showcase-meta">Adiciona serviços e preços para facilitar a escolha dos clientes.</p>')+'</div>';
 open.href=item.url;open.removeAttribute('aria-disabled');
}
function updateOwnerGrowthKit(){
 const item=ownerShareUrl(),link=$('ownerGrowthLink'),list=$('ownerGrowthChecklist');
 if(!item){
  link.textContent='Selecciona um salão publicado para preparar a divulgação.';
  list.innerHTML='<li>Publica o teu perfil para activar o kit de divulgação.</li>';
  $('ownerGrowthScore').textContent='0/8';$('ownerGrowthMeter').style.width='0%';
  updateOwnerProfileShowcase(null);return;
 }
 link.textContent=item.url;
 const salon=item.salon,services=(state.services||[]).filter(x=>x.salon_id===salon.id);
 const photos=(state.images||[]).filter(x=>x.salon_id===salon.id);
 const hours=(state.hours||[]).filter(x=>x.salon_id===salon.id);
 const checks=[
  ['Nome público do salão',!!String(salon.name||'').trim()],
  ['Descrição clara (40 ou mais caracteres)',String(salon.description||'').trim().length>=40],
  ['Telefone ou WhatsApp de contacto',!!String(salon.phone||salon.whatsapp||'').trim()],
  ['Província, distrito e bairro',!!(salon.province&&salon.district&&salon.neighborhood)],
  ['Pelo menos 3 serviços publicados',services.length>=3],
  ['Pelo menos 3 fotografias no perfil',photos.length>=3],
  ['Especialidades ou experiência profissional',!!((salon.specialties||[]).length||salon.experience_years||salon.certificates)],
  ['Horários de atendimento definidos',hours.length>=5]
 ];
 const score=checks.filter(x=>x[1]).length;
 $('ownerGrowthScore').textContent=score+'/8';$('ownerGrowthMeter').style.width=(score/8*100)+'%';
 list.innerHTML=checks.map(([label,done])=>'<li class="'+(done?'done':'')+'">'+(done?'✓ ':'○ ')+safe(label)+'</li>').join('');
 updateOwnerProfileShowcase(item);
}
$('ownerProfilePreviewEdit').addEventListener('click',()=>{$('ownerProfileForm').scrollIntoView({behavior:'smooth',block:'start'});$('ownerProfileName').focus({preventScroll:true});});

$('ownerShareSalon').addEventListener('change',updateOwnerGrowthKit);
$('ownerGrowthWhatsapp').addEventListener('click',()=>{
 const item=ownerShareUrl();if(!item)return;
 window.open('https://wa.me/?text='+encodeURIComponent(ownerMarketingText(item)),'_blank','noopener,noreferrer');
 $('ownerGrowthStatus').textContent='Mensagem preparada. Escolhe o contacto ou grupo no WhatsApp e envia.';
});
$('ownerGrowthCopyText').addEventListener('click',async()=>{
 const item=ownerShareUrl();if(!item)return;
 try{await copyOwnerShareUrl(ownerMarketingText(item));$('ownerGrowthStatus').textContent='Texto promocional copiado. Já podes colá-lo no Facebook, Instagram, WhatsApp ou no teu estado.';}
 catch(error){$('ownerGrowthStatus').textContent='Não foi possível copiar automaticamente. Usa o botão de partilha.';}
});
$('ownerGrowthNativeShare').addEventListener('click',async()=>{
 const item=ownerShareUrl();if(!item)return;
 try{if(navigator.share){await navigator.share({title:'Conhece '+item.name+' | MOZ SALÕES',text:ownerMarketingText(item),url:item.url});$('ownerGrowthStatus').textContent='Partilha concluída.';}
 else{await copyOwnerShareUrl(ownerMarketingText(item));$('ownerGrowthStatus').textContent='Texto e link copiados para partilhares.';}}
 catch(error){if(error?.name!=='AbortError')$('ownerGrowthStatus').textContent='Não foi possível abrir a partilha neste dispositivo.';}
});

// A sessão é verificada antes de abrir o directório público.
}