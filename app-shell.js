(function(){
'use strict';
// Proposal actions are enabled only with the matching server-side migration and RLS guard.
const SUPABASE_URL='https://wxwbxvvjsgmsrukdfmzq.supabase.co';
const SUPABASE_PUBLISHABLE_KEY='sb_publishable_W7Kyr0OpmOnGqApgnK8Oyg_uyT7RiXB';
const $=id=>document.getElementById(id);
const state={client:null,session:null,profile:null,salons:[],services:[],ownerSalons:[],notifications:[],bookings:[],mode:'login',channel:null,poll:null,installPrompt:null,activeTab:'home',offlineOnly:false,notificationBaseline:false,bookingBaseline:false,appointmentChannels:[],pollBusy:false,recentAttention:new Map(),salonSearchTimer:null,feedPosts:[],feedUpdatedAt:0,feedLoaded:false,feedLoading:false,feedHasMore:false,feedPreviewUrl:null};
const safe=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cacheKey=(kind,id)=>'moz-app:'+kind+':v1:'+id;
function readStoredSession(){
 try{const raw=localStorage.getItem('sb-wxwbxvvjsgmsrukdfmzq-auth-token');const parsed=raw?JSON.parse(raw):null;const session=parsed?.currentSession||parsed;if(session?.user?.id)return {user:session.user};}catch(error){console.warn('Não foi possível recuperar a sessão local:',error);}return null;
}
function loadOfflineWorkspace(){
 const session=readStoredSession();
 state.offlineOnly=true;state.session=session;
 if(session){
  try{state.profile=JSON.parse(localStorage.getItem(cacheKey('profile',session.user.id))||'null');state.ownerSalons=JSON.parse(localStorage.getItem(cacheKey('owner-salons',session.user.id))||'[]');}catch{state.profile=null;state.ownerSalons=[];}
  if(!state.profile)state.profile={id:session.user.id,full_name:session.user.user_metadata?.full_name||'',email:session.user.email,role:'customer'};
  showSignedIn(session);loadDirectory();loadBookings();loadNotifications();
  const tab=location.hash.replace(/^#/,'');switchTab(['home','explore','bookings','notifications','tools','account'].includes(tab)?tab:'home');
 }else{
  $('authPanel').hidden=false;$('signedInArea').hidden=false;$('appTabBar').hidden=false;
  loadDirectory();switchTab('explore');
 }
}
function preferenceKey(name){const uid=state.session?.user?.id||'guest';return 'moz-app:'+name+':v1:'+uid;}
function readPreference(name,fallback){try{const value=localStorage.getItem(preferenceKey(name));return value===null?fallback:value;}catch{return fallback;}}
function applyGeneralPreferences(){const theme=readPreference('theme','system'),textSize=readPreference('text-size','normal'),contrast=readPreference('contrast','normal');const dark=theme==='dark'||(theme==='system'&&window.matchMedia?.('(prefers-color-scheme: dark)').matches);document.body.dataset.theme=dark?'dark':'light';document.body.dataset.contrast=contrast==='high'?'high':'normal';document.documentElement.style.colorScheme=dark?'dark':'light';document.body.classList.toggle('text-large',textSize==='large');const themeControl=$('appThemeSelect'),sizeControl=$('appTextSize'),contrastControl=$('appContrastSelect'),hapticsControl=$('appHapticsToggle');if(themeControl)themeControl.value=theme;if(sizeControl)sizeControl.value=textSize;if(contrastControl)contrastControl.value=contrast;if(hapticsControl)hapticsControl.checked=readPreference('haptics','true')==='true';}
function hapticsEnabled(){return readPreference('haptics','true')==='true';}
function signalHaptic(){if(hapticsEnabled()&&typeof navigator.vibrate==='function'){try{navigator.vibrate([90,45,90]);}catch{}}}
function animationsEnabled(){const uid=state.session?.user?.id||'guest';return localStorage.getItem('moz-app:animations:v1:'+uid)!=='false';}
function applyAnimationPreference(){document.body.classList.toggle('motion-disabled',!animationsEnabled());const control=$('appAnimationsToggle');if(control)control.checked=animationsEnabled();}
function animateArrival(selector){
 if(!animationsEnabled())return;
 document.querySelectorAll(selector).forEach(node=>{node.classList.remove('notification-arrival');void node.offsetWidth;node.classList.add('notification-arrival');});
}
function signalOwnerAttention(kind,detail=''){
 const now=Date.now(),last=state.recentAttention.get(kind)||0;
 if(now-last<3500)return;
 state.recentAttention.set(kind,now);
 animateArrival('[data-tab="notifications"], [data-go="notifications"]');
 if(kind==='booking')animateArrival('[data-tab="bookings"], [data-go="bookings"], #ownerAppPanel, #ownerMetrics, #ownerAgendaTools, #bookingLists');
 if(animationsEnabled()&&detail)toast(detail);
}
function animateIncomingNotification(notification){
 signalHaptic();
 const type=String(notification?.notification_type||'');
 if(type.startsWith('appointment_')||type.includes('booking'))signalOwnerAttention('booking',notification?.title||'Novo movimento numa marcação.');
 else signalOwnerAttention('notification',notification?.title||'Tens uma nova notificação.');
}
function toast(message){const node=$('appToast');node.textContent=message;node.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>node.classList.remove('show'),3200);}
function message(id,text,type=''){const node=$(id);if(node){node.textContent=text;node.className='inline-message'+(type?' '+type:'');}}
function setNetwork(){const node=$('networkState');node.textContent=navigator.onLine?'Online':'Offline';node.className='network-pill '+(navigator.onLine?'online':'offline');}
function switchTab(tab){state.activeTab=tab;document.querySelectorAll('.app-screen').forEach(n=>n.hidden=n.id!=='screen-'+tab);document.querySelectorAll('[data-tab]').forEach(b=>{const active=b.dataset.tab===tab;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});if(tab==='notifications')loadNotifications();if(tab==='bookings')loadBookings();if(tab==='explore')renderSalons();if(tab==='home'){renderHome();loadSocialFeed();}if(tab==='tools')renderTasks();}
function renderSocialFeed(){
 const list=$('socialFeedList');if(!list)return;
 const posts=state.feedPosts||[];
 list.replaceChildren();
 if(!posts.length){
  const empty=document.createElement('div');empty.className='empty-state';empty.textContent='Ainda não há publicações da comunidade. Quando os salões e profissionais partilharem os seus trabalhos, vão aparecer aqui.';
  list.appendChild(empty);$('loadMoreFeed').hidden=true;return;
 }
 for(const post of posts){
  const salon=state.salons.find(item=>item.id===post.salon_id)||{};
  const name=post.salon_name||salon.name||'Salão MOZ SALÕES';
  const locationText=post.location||[salon.neighborhood,salon.city,salon.district,salon.province].filter(Boolean).join(', ');
  const date=post.created_at?new Date(post.created_at).toLocaleDateString('pt-MZ',{day:'2-digit',month:'short',year:'numeric'}):'';
  const card=document.createElement('article');card.className='social-post-card';
  const header=document.createElement('header');header.className='social-post-author';
  const avatar=document.createElement('div');avatar.className='avatar';avatar.textContent=(name[0]||'M').toUpperCase();
  const identity=document.createElement('div');
  const author=document.createElement('strong');author.textContent=name;
  const meta=document.createElement('small');meta.textContent=(locationText||'Moçambique')+(date?' · '+date:'');
  identity.append(author,meta);header.append(avatar,identity);
  const caption=document.createElement('p');caption.className='social-post-caption';caption.textContent=post.caption||'';
  card.append(header,caption);
  if(post.image_url){
   const image=document.createElement('img');image.className='social-post-image';image.src=post.image_url;image.alt='Trabalho publicado por '+name;image.loading='lazy';image.decoding='async';card.appendChild(image);
  }
  const footer=document.createElement('footer');footer.className='social-post-actions';
  const label=document.createElement('span');label.textContent='Partilhado no MOZ SALÕES';
  const share=document.createElement('button');share.type='button';share.dataset.feedShare=String(post.id);share.textContent='Partilhar';
  footer.append(label,share);card.appendChild(footer);list.appendChild(card);
 }
 $('loadMoreFeed').hidden=!state.feedHasMore;
}
async function loadSocialFeed({force=false,append=false}={}){
 if(state.feedLoading)return;
 const key='moz-app:public-feed:v1';
 if(!append&&!state.feedLoaded){
  try{const cached=JSON.parse(localStorage.getItem(key)||'null');if(cached&&Array.isArray(cached.posts)){state.feedPosts=cached.posts;state.feedUpdatedAt=Number(cached.updatedAt)||0;state.feedLoaded=true;state.feedHasMore=typeof cached.hasMore==='boolean'?cached.hasMore:cached.posts.length>=6;renderSocialFeed();}}catch{}
 }
 if(!force&&!append&&state.feedLoaded&&Date.now()-state.feedUpdatedAt<300000){renderSocialFeed();return;}
 if(!navigator.onLine||!state.client||state.offlineOnly){
  $('socialFeedStatus').textContent=state.feedPosts.length?'Offline · a mostrar publicações guardadas neste dispositivo.':'Liga-te à Internet para consultar as publicações.';
  renderSocialFeed();return;
 }
 state.feedLoading=true;$('refreshFeed').disabled=true;$('loadMoreFeed').disabled=true;
 if(!state.feedPosts.length){const loading=document.createElement('div');loading.className='empty-state';loading.textContent='A carregar publicações…';$('socialFeedList').replaceChildren(loading);}
 try{
  let request=state.client.from('salon_posts').select('id,salon_id,image_path,caption,created_at').order('created_at',{ascending:false}).order('id',{ascending:false}).limit(6);
  if(append&&state.feedPosts.length){
   const last=state.feedPosts[state.feedPosts.length-1];
   request=request.or('created_at.lt.'+last.created_at+',and(created_at.eq.'+last.created_at+',id.lt.'+last.id+')');
  }
  const {data,error}=await request;if(error)throw error;
  const page=(data||[]).map(post=>{
   const salon=state.salons.find(item=>item.id===post.salon_id)||{};
   return {...post,salon_name:salon.name||'Salão MOZ SALÕES',location:[salon.neighborhood,salon.city,salon.district,salon.province].filter(Boolean).join(', '),image_url:state.client.storage.from('salon-images').getPublicUrl(post.image_path).data.publicUrl};
  });
  state.feedPosts=append?[...state.feedPosts,...page]:page;
  state.feedHasMore=page.length===6;state.feedUpdatedAt=Date.now();state.feedLoaded=true;
  try{localStorage.setItem(key,JSON.stringify({updatedAt:state.feedUpdatedAt,posts:state.feedPosts,hasMore:state.feedHasMore}));}catch{}
  $('socialFeedStatus').textContent='Publicações carregadas · actualização manual ou ao abrir o Início.';
 }catch(error){
  $('socialFeedStatus').textContent=state.feedPosts.length?'Não foi possível actualizar. A mostrar a última cópia guardada.':'Não foi possível carregar as publicações. Tenta novamente.';
  console.warn('Feed social indisponível:',error.message);
 }finally{
  state.feedLoading=false;$('refreshFeed').disabled=false;$('loadMoreFeed').disabled=false;renderSocialFeed();
 }
}
function updateNotificationDot(){const dot=$('notificationDot');if(dot)dot.hidden=!(state.notifications||[]).some(n=>!n.read_at);const summary=$('summaryNotifications');if(summary){summary.hidden=true;summary.textContent='';}}
function statusLabel(s){return ({pending:'A aguardar resposta',reschedule_proposed:'Novo horário proposto',accepted:'Confirmada',rejected:'Recusada',cancelled:'Cancelada',completed:'Concluída'})[s]||s;}
function normalizePhone(value){let d=String(value||'').replace(/\D/g,'');if(d.startsWith('00'))d=d.slice(2);if(d.startsWith('258'))d=d.slice(3);if(d.length===10&&d.startsWith('0'))d=d.slice(1);if(d.length===9&&d.startsWith('8'))d='258'+d;return /^2588[2-7]\d{7}$/.test(d)?d:'';}
function localDate(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
function prettyDate(date,time){try{return new Date(date+'T'+String(time||'00:00').slice(0,5)).toLocaleString('pt-MZ',{dateStyle:'medium',timeStyle:'short'});}catch{return date+' '+time;}}
function setAuthMode(mode){state.mode=mode;const reg=mode==='register';$('loginMode').classList.toggle('selected',!reg);$('registerMode').classList.toggle('selected',reg);$('fullNameWrap').hidden=!reg;$('fullName').required=reg;$('password').autocomplete=reg?'new-password':'current-password';$('authSubmit').textContent=reg?'Criar conta':'Entrar';$('forgotPassword').hidden=reg;message('authMessage','');}
async function loadProfile(session){
 const uid=session.user.id;
 if(!navigator.onLine||!state.client){
  state.profile=JSON.parse(localStorage.getItem(cacheKey('profile',uid))||'null');
  state.ownerSalons=JSON.parse(localStorage.getItem(cacheKey('owner-salons',uid))||'[]');
  if(!state.profile)state.profile={id:uid,full_name:session.user.user_metadata?.full_name||'',email:session.user.email,role:'customer'};
  return;
 }
 const {data,error}=await state.client.from('profiles').select('id,full_name,email,role').eq('id',uid).maybeSingle();
 if(error)throw error;state.profile=data||{id:uid,full_name:session.user.user_metadata?.full_name||'',email:session.user.email,role:'customer'};
 const {data:salons,error:salonError}=await state.client.from('salons').select('id,owner_id,name,status,description,phone,whatsapp,province,district,city,neighborhood,address,provider_type').eq('owner_id',uid).order('created_at',{ascending:false});
 if(salonError)throw salonError;state.ownerSalons=salons||[];
 try{localStorage.setItem(cacheKey('profile',uid),JSON.stringify(state.profile));localStorage.setItem(cacheKey('owner-salons',uid),JSON.stringify(state.ownerSalons));}catch{}
}
function showSignedIn(session){
 state.session=session;applyGeneralPreferences();applyAnimationPreference();document.body.dataset.workspaceRole=state.ownerSalons.length?'owner':(state.profile?.role==='provider'?'professional':'customer');$('authPanel').hidden=true;$('signedInArea').hidden=false;$('appTabBar').hidden=false;
 const name=state.profile?.full_name||session.user.user_metadata?.full_name||session.user.email?.split('@')[0]||'Utilizador';
 $('welcomeTitle').textContent='Olá, '+name.split(' ')[0]+'.';$('accountName').textContent=name;$('accountEmail').textContent=session.user.email||'';$('accountAvatar').textContent=(name[0]||'M').toUpperCase();$('accountRole').textContent=state.ownerSalons.length?'Área profissional':'Conta de cliente';
 $('welcomeText').textContent=state.ownerSalons.length?'Acompanha a comunidade, divulga o teu trabalho e gere os teus clientes.':'Descobre trabalhos, profissionais e novidades da comunidade.';
 $('socialFeedCompose').hidden=!state.ownerSalons.some(salon=>salon.status==='active');
 if(! $('socialFeedCompose').hidden){
  $('socialPostSalon').innerHTML=state.ownerSalons.filter(salon=>salon.status==='active').map(salon=>'<option value="'+safe(salon.id)+'">'+safe(salon.name)+'</option>').join('');
 }
 $('professionalToolsLink').hidden=!state.ownerSalons.length;$('ownerAppPanel').hidden=!state.ownerSalons.length;
}
async function refreshSession(session){
 if(!session){state.session=null;state.profile=null;state.ownerSalons=[];state.notifications=[];state.bookings=[];$('authPanel').hidden=false;$('signedInArea').hidden=true;$('appTabBar').hidden=true;if(state.channel){state.client.removeChannel(state.channel);state.channel=null;}state.appointmentChannels.forEach(channel=>state.client.removeChannel(channel));state.appointmentChannels=[];state.bookingBaseline=false;state.notificationBaseline=false;if(state.poll){clearInterval(state.poll);state.poll=null;}return;}
 try{await loadProfile(session);showSignedIn(session);await Promise.all([loadDirectory(),loadBookings(),loadNotifications()]);startLiveSync(session.user.id);const requestedTab=location.hash.replace(/^#/,'');switchTab(['home','explore','bookings','notifications','tools','account'].includes(requestedTab)?requestedTab:'home');}catch(error){toast('Não foi possível sincronizar a conta: '+(error.message||'erro'));showSignedIn(session);loadNotifications();}
}
async function loadDirectory(){
 const directoryKey='moz-app:directory:v1',servicesKey='moz-app:services:v1',updatedKey='moz-app:directory-updated:v1';
 const readCache=()=>{try{state.salons=JSON.parse(localStorage.getItem(directoryKey)||'[]');state.services=JSON.parse(localStorage.getItem(servicesKey)||'[]');return state.salons.length>0||state.services.length>0;}catch{state.salons=[];state.services=[];return false;}};
 const hasCache=readCache(),lastUpdate=Number(localStorage.getItem(updatedKey)||0);
 // Directory content changes infrequently; reuse the local copy for five minutes to
 // avoid repeated large REST responses during tab changes and app resume.
 if(hasCache&&Date.now()-lastUpdate<300000){renderSalons();return;}
 if(!navigator.onLine||!state.client){renderSalons();return;}
 try{
  const [{data:salons,error:salonError},{data:services,error:serviceError}]=await Promise.all([
   state.client.from('salons').select('id,name,description,phone,whatsapp,province,district,city,neighborhood,address,provider_type,status').eq('status','active').order('name').limit(100),
   state.client.from('services').select('id,salon_id,name,price,description,active').eq('active',true).limit(300)
  ]);
  if(salonError)throw salonError;if(serviceError)throw serviceError;
  state.salons=salons||[];state.services=services||[];
  try{localStorage.setItem(directoryKey,JSON.stringify(state.salons));localStorage.setItem(servicesKey,JSON.stringify(state.services));localStorage.setItem(updatedKey,String(Date.now()));}catch{}
 }catch(error){
  if(!hasCache)throw error;
  console.warn('A actualizar o directório mais tarde; a usar a última cópia guardada:',error);
 }
 renderSalons();
}
function syncSalonFilters(){
 const province=$('salonProvinceFilter'),service=$('salonServiceFilter');if(!province||!service)return;
 const provinces=[...new Set(state.salons.map(s=>String(s.province||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt'));
 const serviceNames=[...new Set(state.services.map(s=>String(s.name||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt'));
 const provinceKey=provinces.join('|'),serviceKey=serviceNames.join('|');
 if(province.dataset.optionsKey!==provinceKey){const selected=province.value;province.innerHTML='<option value="">Todas as províncias</option>'+provinces.map(v=>'<option value="'+safe(v)+'">'+safe(v)+'</option>').join('');province.dataset.optionsKey=provinceKey;if(provinces.includes(selected))province.value=selected;}
 if(service.dataset.optionsKey!==serviceKey){const selected=service.value;service.innerHTML='<option value="">Todos os serviços</option>'+serviceNames.map(v=>'<option value="'+safe(v)+'">'+safe(v)+'</option>').join('');service.dataset.optionsKey=serviceKey;if(serviceNames.includes(selected))service.value=selected;}
}
function normalizeSearchText(value){return String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-MZ').trim();}
function scheduleSalonRender(){
 clearTimeout(state.salonSearchTimer);
 state.salonSearchTimer=setTimeout(()=>{state.salonSearchTimer=null;renderSalons();},120);
}
function renderSalons(){
 const list=$('salonResults');if(!list)return;
 syncSalonFilters();
 if(!state.salons.length){list.innerHTML='<div class="empty-state">Ainda não há perfis guardados. Liga-te à Internet para actualizar a pesquisa.</div>';return;}
 const q=normalizeSearchText($('salonSearch')?.value||'');
 const province=$('salonProvinceFilter')?.value||'',serviceName=normalizeSearchText($('salonServiceFilter')?.value||'');
 const rawMax=$('salonMaxPriceFilter')?.value||'',maxPrice=rawMax===''?null:Number(rawMax);
 const servicesBySalon=new Map();
 state.services.forEach(service=>{
  if(!service?.salon_id)return;
  if(!servicesBySalon.has(service.salon_id))servicesBySalon.set(service.salon_id,[]);
  servicesBySalon.get(service.salon_id).push(service);
 });
 const filtered=state.salons.filter(s=>{
  const services=servicesBySalon.get(s.id)||[];
  const searchable=normalizeSearchText([s.name,s.description,s.province,s.district,s.city,s.neighborhood,s.address,...services.map(v=>v.name)].filter(Boolean).join(' '));
  if(q&&!searchable.includes(q))return false;
  if(province&&s.province!==province)return false;
  if(serviceName&&!services.some(v=>normalizeSearchText(v.name)===serviceName))return false;
  if(maxPrice!==null&&(!Number.isFinite(maxPrice)||maxPrice<0||!services.some(v=>v.price!==null&&v.price!==undefined&&Number.isFinite(Number(v.price))&&Number(v.price)<=maxPrice)))return false;
  return true;
 });
 const summary=$('salonFilterSummary');if(summary)summary.textContent=filtered.length+' de '+state.salons.length+' perfis encontrados';
 list.innerHTML=filtered.length?filtered.map(s=>{
  let services=servicesBySalon.get(s.id)||[];
  if(serviceName)services=services.filter(v=>normalizeSearchText(v.name)===serviceName);
  if(maxPrice!==null)services=services.filter(v=>v.price!==null&&v.price!==undefined&&Number.isFinite(Number(v.price))&&Number(v.price)<=maxPrice);
  services=services.slice(0,4);
  const profileUrl=new URL('./?salao='+encodeURIComponent(s.id),location.href).href;
  const whatsappNumber=normalizePhone(s.whatsapp)||normalizePhone(s.phone);
  const whatsappLink=whatsappNumber?'<a class="salon-contact-link" href="https://wa.me/'+whatsappNumber+'?text='+encodeURIComponent('Olá! Encontrei o teu perfil no MOZ SALÕES e gostaria de saber mais sobre os serviços.')+'" target="_blank" rel="noopener noreferrer">WhatsApp</a>':'';
  return '<article class="salon-card"><div class="salon-card-head"><div><h3>'+safe(s.name)+'</h3><p class="salon-location">⌖ '+safe([s.neighborhood,s.city,s.district,s.province].filter(Boolean).join(', ')||'Moçambique')+'</p></div><span class="role-pill">'+(s.provider_type==='independent'?'Profissional':'Salão')+'</span></div><p class="salon-description">'+safe(s.description||'Perfil de beleza no MOZ SALÕES.')+'</p><div class="service-chips">'+(services.map(v=>'<span class="service-chip">'+safe(v.name)+(v.price!==null&&v.price!==undefined?' · '+safe(v.price)+' MT':'')+'</span>').join('')||'<span class="service-chip">Serviços por consulta</span>')+'</div><div class="salon-card-actions"><a class="salon-profile-link" href="'+safe(profileUrl)+'">Ver perfil público</a>'+whatsappLink+'<button type="button" data-share-salon="'+safe(s.id)+'">Partilhar perfil</button><button class="primary-button" type="button" data-book-salon="'+safe(s.id)+'">Pedir marcação</button></div></article>';
 }).join(''):'<div class="empty-state">Não encontrámos resultados com estes critérios. Experimenta retirar um filtro.</div>';
}
async function shareDiscoveredSalon(salonId,button){
 const salon=state.salons.find(item=>item.id===salonId);if(!salon)return;
 const url=new URL('./?salao='+encodeURIComponent(salon.id),location.href).href;
 const payload={title:salon.name,text:'Conhece '+salon.name+' no MOZ SALÕES. Consulta os serviços e contactos.',url};
 button.disabled=true;
 try{
  if(navigator.share){await navigator.share(payload);toast('Obrigado por divulgares este perfil.');}
  else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url);toast('Link do perfil copiado. Já podes partilhar.');}
  else{window.prompt('Copia o link público deste perfil:',url);}
 }catch(error){if(error?.name!=='AbortError')toast('Não foi possível partilhar agora.');}
 finally{button.disabled=false;}
}
function openBooking(salonId){
 if(!state.session){toast('Entra na tua conta para pedir uma marcação.');$('authPanel').hidden=false;$('authPanel').scrollIntoView({behavior:'smooth'});return;}
 const salon=state.salons.find(s=>s.id===salonId);if(!salon)return;
 $('bookingSalonName').textContent=salon.name;$('bookingService').innerHTML='<option value="">Escolher serviço (opcional)</option>'+state.services.filter(v=>v.salon_id===salonId).map(v=>'<option value="'+safe(v.id)+'">'+safe(v.name)+(v.price!==null&&v.price!==undefined?' — '+safe(v.price)+' MT':'')+'</option>').join('');
 $('bookingDate').min=localDate();$('bookingDate').value='';$('bookingTime').value='';$('bookingPhone').value='';$('bookingNote').value='';$('bookingDialog').dataset.salonId=salonId;message('bookingMessage','');
 $('bookingDialog').showModal();
}
async function sendBooking(event){
 event.preventDefault();if(!navigator.onLine){message('bookingMessage','Precisas de Internet para enviar o pedido.','error');return;}
 const salonId=$('bookingDialog').dataset.salonId,phone=normalizePhone($('bookingPhone').value),date=$('bookingDate').value,time=$('bookingTime').value;
 if(!phone){message('bookingMessage','Indica um número moçambicano válido, por exemplo 82xxxxxxx.','error');return;}
 if(!date||date<localDate()||!time){message('bookingMessage','Escolhe uma data futura e uma hora.','error');return;}
 const payload={salon_id:salonId,service_id:$('bookingService').value||null,customer_id:state.session.user.id,customer_phone:phone,appointment_date:date,appointment_time:time,customer_note:$('bookingNote').value.trim()||null,status:'pending'};
 $('sendBooking').disabled=true;
 try{const {data,error}=await state.client.from('appointments').insert(payload).select('id').single();if(error)throw error;$('bookingDialog').close();toast('Pedido enviado. Aguarda a resposta do salão.');await loadBookings();switchTab('bookings');}
 catch(error){message('bookingMessage','Não foi possível enviar: '+(error.message||'erro desconhecido'),'error');}
 finally{$('sendBooking').disabled=false;}
}
async function loadBookings(){
 if(!state.session)return;
 const userId=state.session.user.id;
 if(!navigator.onLine||!state.client){try{state.bookings=JSON.parse(localStorage.getItem(cacheKey('bookings',userId))||'[]');}catch{state.bookings=[];}renderBookings();renderHome();return;}
 const customerQuery=state.client.from('appointments').select('*').eq('customer_id',userId).order('appointment_date',{ascending:false}).limit(50);
 const ownerQuery=state.ownerSalons.length?state.client.from('appointments').select('*').in('salon_id',state.ownerSalons.map(s=>s.id)).order('appointment_date').limit(100):Promise.resolve({data:[],error:null});
 const [customer,owner]=await Promise.all([customerQuery,ownerQuery]);
 if(customer.error)throw customer.error;if(owner.error)throw owner.error;
 const previousOwner=new Map((state.bookings||[]).filter(a=>a._side==='owner').map(a=>[a.id,a]));
 const salonById=id=>state.salons.find(s=>s.id===id)?.name||state.ownerSalons.find(s=>s.id===id)?.name||'Salão';
 const serviceById=id=>state.services.find(s=>s.id===id)?.name||'Atendimento';
 state.bookings=[...(customer.data||[]).map(a=>({...a,_side:'customer',_salonName:salonById(a.salon_id),_serviceName:serviceById(a.service_id)})),...(owner.data||[]).map(a=>({...a,_side:'owner',_salonName:salonById(a.salon_id),_serviceName:serviceById(a.service_id)})).filter(a=>a.customer_id!==userId)];
 if(state.bookingBaseline){
  const newRequests=state.bookings.filter(a=>a._side==='owner'&&a.status==='pending'&&!previousOwner.has(a.id));
  const changedRequests=state.bookings.filter(a=>a._side==='owner'&&previousOwner.has(a.id)&&previousOwner.get(a.id).status!==a.status);
  if(newRequests.length)signalOwnerAttention('booking',newRequests.length===1?'Nova marcação recebida!':newRequests.length+' novas marcações recebidas!');
  else if(changedRequests.length)signalOwnerAttention('booking','Uma marcação do teu salão foi actualizada.');
 }
 state.bookingBaseline=true;
 try{localStorage.setItem(cacheKey('bookings',userId),JSON.stringify(state.bookings));}catch{}
 renderBookings();renderHome();
}
function renderHome(){
 const bookings=state.bookings||[];
 $('summaryBookings').textContent=String(bookings.length);
 $('summaryPending').textContent=String(bookings.filter(a=>a.status==='pending'||a.status==='reschedule_proposed').length);
 $('summaryNotifications').textContent='';$('summaryNotifications').hidden=true;
 const metrics=$('ownerMetrics');
 if(metrics){
  const isOwner=state.ownerSalons.length>0;metrics.hidden=!isOwner;
  if(isOwner){
   const ownerBookings=bookings.filter(a=>a._side==='owner');
   const customerCounts=new Map();
   ownerBookings.forEach(a=>{if(a.customer_id)customerCounts.set(a.customer_id,(customerCounts.get(a.customer_id)||0)+1);});
   $('ownerMetricTotal').textContent=String(ownerBookings.length);
   $('ownerMetricConfirmed').textContent=String(ownerBookings.filter(a=>a.status==='accepted'||a.status==='completed').length);
   $('ownerMetricReturning').textContent=String([...customerCounts.values()].filter(count=>count>1).length);
  }
 }
 const upcoming=bookings.filter(a=>a.appointment_date>=localDate()&&!['rejected','cancelled','completed'].includes(a.status)).sort((a,b)=>(a.appointment_date+a.appointment_time).localeCompare(b.appointment_date+b.appointment_time)).slice(0,3);
 $('homeAppointments').innerHTML=upcoming.length?upcoming.map(a=>'<article class="booking-card"><div class="booking-card-head"><div><h3>'+safe(a._salonName||'Salão')+'</h3><p>'+safe(prettyDate(a.appointment_date,a.appointment_time))+'</p></div><span class="status '+safe(a.status)+'">'+safe(statusLabel(a.status))+'</span></div></article>').join(''):'<div class="empty-state">Ainda não tens próximas marcações.</div>';
}
function exportOwnerAgenda(){
 const selectedDate=$('ownerAgendaDate')?.value||'';
 const rows=(state.bookings||[]).filter(a=>a._side==='owner'&&(!selectedDate||a.appointment_date===selectedDate))
  .sort((a,b)=>(a.appointment_date+a.appointment_time).localeCompare(b.appointment_date+b.appointment_time));
 if(!rows.length){toast('Não há marcações para exportar neste período.');return;}
 const cell=value=>'"'+String(value??'').replace(/"/g,'""').replaceAll(String.fromCharCode(13),' ').replaceAll(String.fromCharCode(10),' ')+'"';
 const header=['Data','Hora','Salão','Serviço','Estado','Resposta do salão'];
 const lines=[header,...rows.map(a=>[a.appointment_date,String(a.appointment_time||'').slice(0,5),a._salonName||'Salão',a._serviceName||'Atendimento',statusLabel(a.status),a.owner_response||''])];
 const csv=String.fromCharCode(65279)+lines.map(row=>row.map(cell).join(';')).join(String.fromCharCode(13,10));
 const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'});
 const url=URL.createObjectURL(blob),link=document.createElement('a');
 link.href=url;link.download='moz-saloes-agenda-'+(selectedDate||localDate())+'.csv';
 document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 toast(rows.length+' marcação(ões) exportadas. Dados pessoais dos clientes não são incluídos.');
}
function renderBookings(){
 const list=$('bookingLists');if(!list)return;
 if(!state.session){list.innerHTML='<div class="empty-state">Entra na tua conta para veres as marcações.</div>';return;}
 const agendaTools=$('ownerAgendaTools'),agendaDate=$('ownerAgendaDate');
 if(agendaTools)agendaTools.hidden=!state.ownerSalons.length;
 if(!state.bookings.length){list.innerHTML='<div class="empty-state">Ainda não tens marcações. Descobre um salão e envia o teu primeiro pedido.</div>';if($('ownerAgendaSummary'))$('ownerAgendaSummary').textContent='Ainda sem marcações registadas.';return;}
 const customer=state.bookings.filter(a=>a._side==='customer');
 const allOwner=state.bookings.filter(a=>a._side==='owner');
 const selectedDate=agendaDate?.value||'';
 const owner=selectedDate?allOwner.filter(a=>a.appointment_date===selectedDate):allOwner;
 const agendaSummary=$('ownerAgendaSummary');
 if(agendaSummary&&state.ownerSalons.length){
  const dayLabel=selectedDate?new Date(selectedDate+'T12:00:00').toLocaleDateString('pt-MZ',{dateStyle:'full'}):'Todos os dias';
  agendaSummary.textContent=dayLabel+' · '+owner.length+' marcação(ões)'+(owner.length?' · '+owner.filter(a=>a.status==='pending').length+' pendente(s)':'');
 }
 const card=a=>{
  const owner=a._side==='owner',status=a.status;
  const canWrite=navigator.onLine&&!!state.client&&!state.offlineOnly;
  const actions=owner&&status==='pending'&&canWrite?'<div class="booking-actions"><button class="accept" data-owner-action="accepted" data-id="'+safe(a.id)+'">Aceitar</button><button class="reject" data-owner-action="rejected" data-id="'+safe(a.id)+'">Recusar</button></div>':'';
  return '<article class="booking-card"><div class="booking-card-head"><div><h3>'+safe(a._salonName)+' · '+safe(a._serviceName)+'</h3><p>'+safe(prettyDate(a.appointment_date,a.appointment_time))+'</p></div><span class="status '+safe(status)+'">'+safe(statusLabel(status))+'</span></div><p>'+(owner?'Pedido recebido':'O teu pedido')+(a.owner_response?' · '+safe(a.owner_response):'')+'</p>'+actions+'</article>';
 };
 list.innerHTML=(owner?'<h2>Pedidos para os meus salões</h2>'+ (owner.length?owner.map(card).join(''):'<div class="empty-state">Não tens pedidos recebidos.</div>'):'')+(customer?'<h2>As minhas marcações</h2>'+(customer.length?customer.map(card).join(''):'<div class="empty-state">Ainda não enviaste pedidos.</div>'):'');
}
async function ownerDecision(id,status,extra={}){if(!navigator.onLine||!state.client)throw new Error('Precisas de Internet para responder à marcação.');const {error}=await state.client.from('appointments').update({status,...extra}).eq('id',id).eq('status','pending');if(error)throw error;toast(status==='accepted'?'Marcação aceite.':'Resposta enviada ao cliente.');await loadBookings();}
async function customerProposal(id,action){
 if(!navigator.onLine||!state.client)throw new Error('Precisas de Internet para responder à proposta.');
 const {data,error:lookup}=await state.client.from('appointments').select('proposed_appointment_date,proposed_appointment_time').eq('id',id).eq('status','reschedule_proposed').maybeSingle();
 if(lookup)throw lookup;if(!data)throw new Error('Esta proposta já não está disponível.');
 const update=action==='accept'?{status:'accepted',appointment_date:data.proposed_appointment_date,appointment_time:data.proposed_appointment_time,proposed_appointment_date:null,proposed_appointment_time:null}:{status:'rejected',proposed_appointment_date:null,proposed_appointment_time:null};
 const {error}=await state.client.from('appointments').update(update).eq('id',id).eq('status','reschedule_proposed');if(error)throw error;toast(action==='accept'?'Novo horário aceite. Marcação confirmada.':'Proposta recusada.');await loadBookings();
}
async function loadNotifications(){
 if(!state.session)return;
 const uid=state.session.user.id,key=cacheKey('notifications',uid),queueKey=cacheKey('read-queue',uid);
 if(!navigator.onLine||!state.client){try{state.notifications=JSON.parse(localStorage.getItem(key)||'[]');}catch{state.notifications=[];}renderNotifications();$('notificationSyncState').textContent='Offline · a mostrar avisos guardados';return;}
 try{
  const queued=JSON.parse(localStorage.getItem(queueKey)||'[]');
  if(Array.isArray(queued)&&queued.length){const {error}=await state.client.from('user_notifications').update({read_at:new Date().toISOString()}).eq('recipient_id',uid).in('id',queued).is('read_at',null);if(!error)localStorage.removeItem(queueKey);}
  const {data,error}=await state.client.from('user_notifications').select('id,notification_type,title,message,metadata,read_at,created_at').eq('recipient_id',uid).order('created_at',{ascending:false}).limit(50);
  if(error)throw error;
  const previousIds=new Set((state.notifications||[]).map(n=>n.id));
  state.notifications=data||[];localStorage.setItem(key,JSON.stringify(state.notifications));$('notificationSyncState').textContent='Actualizado agora';
  if(state.notificationBaseline){const incoming=state.notifications.filter(n=>!previousIds.has(n.id));incoming.slice(0,3).forEach(animateIncomingNotification);}
  state.notificationBaseline=true;
 }catch(error){try{state.notifications=JSON.parse(localStorage.getItem(key)||'[]');}catch{state.notifications=[];}$('notificationSyncState').textContent='A mostrar os avisos guardados';}
 renderNotifications();
}
function renderNotifications(){
 const list=$('appNotifications');if(!list)return;
 if(!state.notifications.length){list.innerHTML='<div class="empty-state">Ainda não tens avisos. As novidades das tuas marcações aparecerão aqui.</div>';updateNotificationDot();return;}
 list.innerHTML=state.notifications.map(n=>'<article class="notification-card '+(n.read_at?'':'unread')+'"><div class="notification-card-head"><h3>'+safe(n.title||'MOZ SALÕES')+'</h3><time>'+safe(n.created_at?new Date(n.created_at).toLocaleString('pt-MZ',{dateStyle:'short',timeStyle:'short'}):'')+'</time></div><p>'+safe(n.message)+'</p>'+(n.read_at?'':'<button type="button" data-read-notification="'+safe(n.id)+'">Marcar como lida</button>')+'</article>').join('');
 updateNotificationDot();
}
function queueNotificationReads(ids){
 const uid=state.session?.user?.id;if(!uid||!ids.length)return;
 const key=cacheKey('read-queue',uid);let queue=[];
 try{queue=JSON.parse(localStorage.getItem(key)||'[]');}catch{}
 const merged=[...new Set([...(Array.isArray(queue)?queue:[]),...ids])];
 try{localStorage.setItem(key,JSON.stringify(merged));}catch(error){console.warn('Não foi possível guardar a fila de leituras offline:',error);}
}
async function markNotification(id){
 const uid=state.session.user.id,now=new Date().toISOString();
 state.notifications=state.notifications.map(n=>n.id===id?{...n,read_at:now}:n);
 try{localStorage.setItem(cacheKey('notifications',uid),JSON.stringify(state.notifications));}catch{}
 if(navigator.onLine&&state.client){const {error}=await state.client.from('user_notifications').update({read_at:now}).eq('id',id).eq('recipient_id',uid).is('read_at',null);if(error){queueNotificationReads([id]);toast('A leitura será sincronizada quando a ligação estabilizar.');}}
 else queueNotificationReads([id]);
 renderNotifications();
}
function taskStorageKey(){return cacheKey('tasks',state.session?.user?.id||'guest');}
function renderTasks(){
 const list=$('taskList');if(!list)return;let tasks=[];try{tasks=JSON.parse(localStorage.getItem(taskStorageKey())||'[]');}catch{}
 list.innerHTML=tasks.length?tasks.map(t=>'<article class="notification-card"><div class="notification-card-head"><label><input type="checkbox" data-task-toggle="'+safe(t.id)+'" '+(t.done?'checked':'')+'> '+safe(t.text)+'</label><button type="button" data-task-delete="'+safe(t.id)+'" aria-label="Apagar tarefa">×</button></div></article>').join(''):'<div class="empty-state">Ainda não adicionaste tarefas.</div>';
}
function saveTasks(tasks){try{localStorage.setItem(taskStorageKey(),JSON.stringify(tasks));}catch{toast('Não foi possível guardar a lista neste dispositivo.');}}
function calculateCommission(){
 const total=Math.max(0,Number($('toolRevenue').value)||0),percent=Math.min(100,Math.max(0,Number($('toolCommission').value)||0));
 const professional=total*percent/100,salon=total-professional;
 $('toolProfessionalShare').textContent=professional.toLocaleString('pt-MZ',{maximumFractionDigits:2})+' MT';
 $('toolSalonShare').textContent=salon.toLocaleString('pt-MZ',{maximumFractionDigits:2})+' MT';
}
function calculateStock(){
 const daily=Math.max(0,Number($('stockDaily').value)||0),lead=Math.max(0,Number($('stockLead').value)||0),safety=Math.max(0,Number($('stockSafety').value)||0);
 $('stockResult').textContent='Ponto de reposição: '+Math.ceil(daily*lead+safety)+' unidades';
}
async function sharePlatform(){
 const url=new URL('./index.html',location.href).href;
 const payload={title:'MOZ SALÕES',text:'Descobre salões, profissionais e oportunidades no sector da beleza em Moçambique.',url};
 try{
  if(navigator.share)await navigator.share(payload);
  else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url);$('appSharePlatformStatus').textContent='Link copiado. Partilha-o com a tua rede.';return;}
  else{$('appSharePlatformStatus').textContent=url;return;}
  $('appSharePlatformStatus').textContent='Obrigado por ajudares a divulgar o MOZ SALÕES.';
 }catch(error){if(error.name!=='AbortError')$('appSharePlatformStatus').textContent='Não foi possível partilhar agora. Tenta novamente.';}
}
async function shareProfessionalProfile(){
 const salon=state.ownerSalons.find(s=>s.status==='active')||state.ownerSalons[0];
 if(!salon){$('shareProfileStatus').textContent='Ainda não tens um perfil registado. Podes criar um no site público.';return;}
 const base=location.href.split('/').slice(0,-1).join('/')+'/';
 const url=base+'?salao='+encodeURIComponent(salon.id);
 try{
  if(navigator.share)await navigator.share({title:salon.name,text:'Conhece o meu perfil no MOZ SALÕES.',url});
  else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url);$('shareProfileStatus').textContent='Link copiado. Já podes partilhar com os teus clientes.';}
  else{$('shareProfileStatus').textContent=url;}
 }catch(error){if(error.name!=='AbortError')$('shareProfileStatus').textContent='Não foi possível partilhar agora.';}
}
function startLiveSync(uid){
 if(state.channel)state.client.removeChannel(state.channel);
 state.channel=state.client.channel('moz-app-notifications-'+uid).on('postgres_changes',{event:'*',schema:'public',table:'user_notifications',filter:'recipient_id=eq.'+uid},()=>{loadNotifications();loadBookings();}).subscribe();
 (state.appointmentChannels||[]).forEach(channel=>state.client.removeChannel(channel));
 state.appointmentChannels=[];
 state.ownerSalons.forEach(salon=>{
  const channel=state.client.channel('moz-app-appointments-'+salon.id)
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'appointments',filter:'salon_id=eq.'+salon.id},payload=>{
    const appointment=payload.new||{};
    if(appointment.customer_id===uid)return;
    signalOwnerAttention('booking','Nova marcação recebida para '+salon.name+'!');
    loadBookings();
   })
   .on('postgres_changes',{event:'UPDATE',schema:'public',table:'appointments',filter:'salon_id=eq.'+salon.id},payload=>{
    if(payload.new?.customer_id!==uid){signalOwnerAttention('booking','Uma marcação do teu salão foi actualizada.');loadBookings();}
   }).subscribe();
  state.appointmentChannels.push(channel);
 });
 if(state.poll)clearInterval(state.poll);
 state.poll=setInterval(async()=>{if(!navigator.onLine||state.pollBusy)return;state.pollBusy=true;try{await Promise.all([loadNotifications(),loadBookings()]);}finally{state.pollBusy=false;}},45000);
}
async function enableNotifications(){
 if(!state.client||!navigator.onLine){toast('Liga-te à Internet para configurar as notificações deste dispositivo.');return;}
 if(!('Notification'in window)){toast('Este navegador não suporta notificações do sistema.');return;}
 const permission=await Notification.requestPermission();
 if(permission!=='granted'){toast('Permite as notificações nas definições do dispositivo.');return;}
 if(window.MOZPushNotifications?.enable){await window.MOZPushNotifications.enable();return;}
 $('ownerNotificationState').textContent='Permissão autorizada. A configuração push ainda não está disponível.';
}
function isInstalledApp(){return window.matchMedia('(display-mode: standalone)').matches||window.matchMedia('(display-mode: fullscreen)').matches||navigator.standalone===true;}
async function init(){
 setNetwork();$('installApp').hidden=isInstalledApp();window.addEventListener('online',()=>{setNetwork();if(state.offlineOnly){location.reload();return;}if(state.session){loadDirectory();loadBookings();loadNotifications();if(state.activeTab==='home')loadSocialFeed({force:true});}});window.addEventListener('offline',setNetwork);
 if('serviceWorker'in navigator){navigator.serviceWorker.register('./sw.js').catch(()=>{});}
 // Playwright serves the app locally on this dedicated port. Never let CI/browser tests
 // authenticate against or generate REST/Realtime traffic for the production Supabase project.
 if(location.hostname==='127.0.0.1'&&location.port==='4173'){loadOfflineWorkspace();return;}
 if(!window.supabase?.createClient){loadOfflineWorkspace();toast('Modo offline: a mostrar os dados já guardados neste dispositivo.');return;}
 state.client=window.supabaseClient=window.supabase.createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
 const {data}=await state.client.auth.getSession();await refreshSession(data?.session||null);
 state.client.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_IN'||event==='SIGNED_OUT'||event==='TOKEN_REFRESHED')setTimeout(()=>refreshSession(session),0);});
}
$('loginMode').addEventListener('click',()=>setAuthMode('login'));$('registerMode').addEventListener('click',()=>setAuthMode('register'));
if(new URLSearchParams(location.search).get('mode')==='register')setAuthMode('register');
$('authForm').addEventListener('submit',async e=>{e.preventDefault();if(!navigator.onLine||!state.client){message('authMessage','Precisas de uma ligação activa para entrar ou criar uma conta.','error');return;}const email=$('email').value.trim().toLowerCase(),password=$('password').value,fullName=$('fullName').value.trim();if(password.length<8){message('authMessage','A palavra-passe deve ter pelo menos 8 caracteres.','error');return;}if(state.mode==='register'&&!fullName){message('authMessage','Indica o teu nome completo.','error');return;}$('authSubmit').disabled=true;try{if(state.mode==='register'){const security=await window.MozPasswordSecurity?.check(password);if(security?.compromised)throw new Error('Esta palavra-passe consta numa lista pública de palavras-passe expostas. Escolhe outra.');if(!security?.checked)message('authMessage','Não foi possível consultar a lista gratuita de palavras-passe expostas. Podes continuar, mas a verificação não ficou concluída.','error');const {data,error}=await state.client.auth.signUp({email,password,options:{data:{full_name:fullName},emailRedirectTo:location.origin+location.pathname}});if(error)throw error;if(!data.session){message('authMessage','Conta criada. Confirma o email e depois entra na aplicação.','success');return;}toast('Conta criada. A preparar a tua aplicação…');}else{const {data,error}=await state.client.auth.signInWithPassword({email,password});if(error)throw error;if(!data.session)throw new Error('A autenticação não devolveu uma sessão.');toast('Sessão iniciada. A preparar a tua aplicação…');}}catch(error){message('authMessage',error.message||'Não foi possível autenticar.','error');}finally{$('authSubmit').disabled=false;}});
$('forgotPassword').addEventListener('click',async()=>{if(!state.client||!navigator.onLine){message('authMessage','Precisas de uma ligação activa para recuperar a palavra-passe.','error');return;}const email=$('email').value.trim().toLowerCase();if(!email){message('authMessage','Introduz o teu email primeiro.','error');return;}const {error}=await state.client.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});message('authMessage',error?'Não foi possível enviar a recuperação: '+error.message:'Se a conta existir, receberás instruções para recuperar a palavra-passe.',error?'error':'success');});
document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>switchTab(b.dataset.tab)));
$('appSettingsShortcut').addEventListener('click',()=>switchTab('account'));
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>switchTab(b.dataset.go)));
$('calculateCommission').addEventListener('click',calculateCommission);$('calculateStock').addEventListener('click',calculateStock);
$('taskForm').addEventListener('submit',e=>{e.preventDefault();const text=$('taskInput').value.trim();if(!text)return;let tasks=[];try{tasks=JSON.parse(localStorage.getItem(taskStorageKey())||'[]');}catch{}tasks.unshift({id:String(Date.now()),text,done:false});saveTasks(tasks);$('taskInput').value='';renderTasks();});
$('taskList').addEventListener('change',e=>{const id=e.target.dataset.taskToggle;if(!id)return;let tasks=[];try{tasks=JSON.parse(localStorage.getItem(taskStorageKey())||'[]');}catch{}saveTasks(tasks.map(t=>t.id===id?{...t,done:e.target.checked}:t));renderTasks();});
$('taskList').addEventListener('click',e=>{const b=e.target.closest('[data-task-delete]');if(!b)return;let tasks=[];try{tasks=JSON.parse(localStorage.getItem(taskStorageKey())||'[]');}catch{}saveTasks(tasks.filter(t=>t.id!==b.dataset.taskDelete));renderTasks();});
$('appSharePlatform').addEventListener('click',sharePlatform);
$('shareProfessionalProfile').addEventListener('click',shareProfessionalProfile);
$('salonSearch').addEventListener('input',scheduleSalonRender);$('salonProvinceFilter').addEventListener('change',renderSalons);$('salonServiceFilter').addEventListener('change',renderSalons);$('salonMaxPriceFilter').addEventListener('input',scheduleSalonRender);$('clearSearch').addEventListener('click',()=>{clearTimeout(state.salonSearchTimer);state.salonSearchTimer=null;$('salonSearch').value='';$('salonProvinceFilter').value='';$('salonServiceFilter').value='';$('salonMaxPriceFilter').value='';renderSalons();});
$('salonResults').addEventListener('click',e=>{const share=e.target.closest('[data-share-salon]');if(share){shareDiscoveredSalon(share.dataset.shareSalon,share);return;}const b=e.target.closest('[data-book-salon]');if(b)openBooking(b.dataset.bookSalon);});
$('closeBooking').addEventListener('click',()=>$('bookingDialog').close());$('appBookingForm').addEventListener('submit',sendBooking);
$('ownerAgendaDate').addEventListener('change',renderBookings);
$('ownerAgendaToday').addEventListener('click',()=>{$('ownerAgendaDate').value=localDate();renderBookings();animateArrival('#ownerAgendaTools');});
$('ownerAgendaAll').addEventListener('click',()=>{$('ownerAgendaDate').value='';renderBookings();animateArrival('#ownerAgendaTools');});
$('ownerAgendaExport').addEventListener('click',exportOwnerAgenda);
$('bookingLists').addEventListener('click',async e=>{const b=e.target.closest('[data-owner-action],[data-customer-action]');if(!b)return;b.disabled=true;try{if(b.dataset.ownerAction)await ownerDecision(b.dataset.id,b.dataset.ownerAction);else await customerProposal(b.dataset.id,b.dataset.customerAction);}catch(error){toast(error.message||'Não foi possível responder.');b.disabled=false;}});
$('bookingLists').addEventListener('submit',async e=>{const form=e.target.closest('[data-proposal-form]');if(!form)return;e.preventDefault();const data=new FormData(form),date=data.get('date'),time=data.get('time');if(!date||date<localDate()||!time){toast('Indica uma data e hora válidas.');return;}const b=form.querySelector('button');b.disabled=true;try{const {error}=await state.client.from('appointments').update({status:'reschedule_proposed',proposed_appointment_date:date,proposed_appointment_time:time,owner_response:'O salão propôs outro horário.'}).eq('id',form.dataset.proposalForm).eq('status','pending');if(error)throw error;toast('Proposta enviada ao cliente.');await loadBookings();}catch(error){toast('Não foi possível enviar a proposta: '+error.message);b.disabled=false;}});
$('appNotifications').addEventListener('click',e=>{const b=e.target.closest('[data-read-notification]');if(b)markNotification(b.dataset.readNotification);});
$('markAllRead').addEventListener('click',async()=>{
 const uid=state.session?.user?.id;if(!uid)return;const unread=state.notifications.filter(n=>!n.read_at);if(!unread.length)return;
 const now=new Date().toISOString(),ids=unread.map(n=>n.id);
 state.notifications=state.notifications.map(n=>({...n,read_at:n.read_at||now}));
 try{localStorage.setItem(cacheKey('notifications',uid),JSON.stringify(state.notifications));}catch{}
 if(navigator.onLine&&state.client){const {error}=await state.client.from('user_notifications').update({read_at:now}).eq('recipient_id',uid).is('read_at',null);if(error){queueNotificationReads(ids);toast('As leituras serão sincronizadas quando a ligação estabilizar.');}}
 else queueNotificationReads(ids);
 renderNotifications();
});
$('enableAppNotifications').addEventListener('click',enableNotifications);$('accountEnableNotifications').addEventListener('click',enableNotifications);
$('appThemeSelect').addEventListener('change',event=>{try{localStorage.setItem(preferenceKey('theme'),event.target.value);}catch{}applyGeneralPreferences();toast('Tema actualizado.');});
$('appContrastSelect').addEventListener('change',event=>{try{localStorage.setItem(preferenceKey('contrast'),event.target.value==='high'?'high':'normal');}catch{}applyGeneralPreferences();toast(event.target.value==='high'?'Contraste reforçado activado.':'Contraste normal activado.');});
$('appTextSize').addEventListener('change',event=>{try{localStorage.setItem(preferenceKey('text-size'),event.target.value);}catch{}applyGeneralPreferences();toast(event.target.value==='large'?'Texto aumentado.':'Texto normal.');});
$('appHapticsToggle').addEventListener('change',event=>{try{localStorage.setItem(preferenceKey('haptics'),String(event.target.checked));}catch{}applyGeneralPreferences();if(event.target.checked)signalHaptic();toast(event.target.checked?'Vibração activada.':'Vibração desactivada.');});
$('appAnimationsToggle').addEventListener('change',event=>{const uid=state.session?.user?.id||'guest';try{localStorage.setItem('moz-app:animations:v1:'+uid,String(event.target.checked));}catch{}applyAnimationPreference();toast(event.target.checked?'Animações activadas.':'Animações desactivadas.');});
$('refreshHome').addEventListener('click',async()=>{await Promise.all([loadDirectory(),loadBookings(),loadNotifications(),loadSocialFeed({force:true})]);toast('Informações actualizadas.');});
$('refreshFeed').addEventListener('click',()=>loadSocialFeed({force:true}));
$('loadMoreFeed').addEventListener('click',()=>loadSocialFeed({append:true}));
$('socialFeedList').addEventListener('click',async event=>{
 const button=event.target.closest('[data-feed-share]');if(!button)return;
 const post=state.feedPosts.find(item=>item.id===button.dataset.feedShare);if(!post)return;
 const salon=state.salons.find(item=>item.id===post.salon_id);
 const text=(salon?.name||post.salon_name||'Salão')+' — '+post.caption;
 try{
  if(navigator.share)await navigator.share({title:'MOZ SALÕES',text,url:location.href});
  else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text+' '+location.href);toast('Texto da publicação copiado.');}
  else toast('A partilha não está disponível neste navegador.');
 }catch(error){if(error.name!=='AbortError')toast('Não foi possível partilhar agora.');}
});
$('openSocialPost').addEventListener('click',()=>{
 if(!state.ownerSalons.some(salon=>salon.status==='active')){toast('É necessário ter um salão activo para publicar.');return;}
 $('socialPostStatus').textContent='';$('socialPostSalon').value=state.ownerSalons.find(salon=>salon.status==='active').id;$('socialPostDialog').showModal();
});
$('closeSocialPost').addEventListener('click',()=>$('socialPostDialog').close());
$('socialPostFile').addEventListener('change',()=>{
 if(state.feedPreviewUrl)URL.revokeObjectURL(state.feedPreviewUrl);
 state.feedPreviewUrl=null;$('socialPostPreview').replaceChildren();$('socialPostPreview').hidden=true;
 const file=$('socialPostFile').files?.[0];if(!file)return;
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024){$('socialPostStatus').textContent='Escolhe uma fotografia JPG, PNG ou WebP até 5 MB.';$('socialPostFile').value='';return;}
 state.feedPreviewUrl=URL.createObjectURL(file);
 const image=document.createElement('img');image.src=state.feedPreviewUrl;image.alt='Pré-visualização da publicação';$('socialPostPreview').appendChild(image);$('socialPostPreview').hidden=false;$('socialPostStatus').textContent='';
});
async function compressSocialImage(file){
 let source=null,release=()=>{};
 if(typeof window.createImageBitmap==='function'){
  try{source=await window.createImageBitmap(file);release=()=>source.close?.();}catch{}
 }
 if(!source){
  const objectUrl=URL.createObjectURL(file),image=new Image();
  try{
   source=await new Promise((resolve,reject)=>{
    image.onload=()=>resolve(image);
    image.onerror=()=>reject(new Error('Não foi possível ler a fotografia escolhida.'));
    image.src=objectUrl;
   });
   release=()=>URL.revokeObjectURL(objectUrl);
  }catch(error){URL.revokeObjectURL(objectUrl);throw error;}
 }
 try{
  const width=source.width||source.naturalWidth,height=source.height||source.naturalHeight;
  if(!width||!height)throw new Error('A fotografia não tem dimensões válidas.');
  const attempts=[{maxSide:1600,quality:0.82},{maxSide:1600,quality:0.68},{maxSide:1280,quality:0.62}];
  let blob=null;
  for(const attempt of attempts){
   const scale=Math.min(1,attempt.maxSide/Math.max(width,height));
   const canvas=document.createElement('canvas');
   canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale));
   const context=canvas.getContext('2d');
   if(!context)throw new Error('Este navegador não conseguiu optimizar a fotografia.');
   context.drawImage(source,0,0,canvas.width,canvas.height);
   blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',attempt.quality));
   if(!blob||blob.type!=='image/webp')throw new Error('Este navegador não suporta a compressão WebP necessária para publicar.');
   if(blob.size<=2*1024*1024)break;
  }
  if(!blob||blob.size>2*1024*1024)throw new Error('A fotografia continua demasiado pesada. Escolhe uma imagem mais leve.');
  return new File([blob],'moz-saloes-post.webp',{type:'image/webp',lastModified:Date.now()});
 }finally{release();}
}
$('socialPostForm').addEventListener('submit',async event=>{
 event.preventDefault();
 if(!state.client||!navigator.onLine||state.offlineOnly){$('socialPostStatus').textContent='Liga-te à Internet para publicar.';return;}
 const salon=state.ownerSalons.find(item=>item.id===$('socialPostSalon').value&&item.status==='active');
 const original=$('socialPostFile').files?.[0],caption=$('socialPostCaption').value.trim();
 if(!salon||!original||!caption){$('socialPostStatus').textContent='Escolhe um salão activo, uma fotografia e escreve uma legenda.';return;}
 if(original.size>5*1024*1024||!['image/jpeg','image/png','image/webp'].includes(original.type)){$('socialPostStatus').textContent='A fotografia deve ser JPG, PNG ou WebP até 5 MB.';return;}
 const button=$('publishSocialPost');button.disabled=true;$('socialPostStatus').textContent='A optimizar a fotografia…';let path=null;
 try{
  const image=await compressSocialImage(original);
  const extension=image.type==='image/webp'?'webp':(image.type==='image/png'?'png':'jpg');
  path=state.session.user.id+'/'+salon.id+'/posts/'+crypto.randomUUID()+'.'+extension;
  $('socialPostStatus').textContent='A publicar…';
  const {error:uploadError}=await state.client.storage.from('salon-images').upload(path,image,{cacheControl:'31536000',upsert:false,contentType:image.type});
  if(uploadError)throw uploadError;
  const {error:insertError}=await state.client.from('salon_posts').insert({salon_id:salon.id,image_path:path,caption});
  if(insertError)throw insertError;
  $('socialPostDialog').close();$('socialPostForm').reset();$('socialPostPreview').replaceChildren();$('socialPostPreview').hidden=true;
  if(state.feedPreviewUrl)URL.revokeObjectURL(state.feedPreviewUrl);state.feedPreviewUrl=null;
  await loadSocialFeed({force:true});toast('Publicação partilhada com a comunidade.');
 }catch(error){
  if(path)await state.client.storage.from('salon-images').remove([path]).catch(()=>{});
  $('socialPostStatus').textContent='Não foi possível publicar: '+(error.message||'erro desconhecido');
 }finally{button.disabled=false;}
});
$('openWebsite').addEventListener('click',()=>location.href='./');$('signOut').addEventListener('click',async()=>{const uid=state.session?.user?.id;if(!state.client){try{navigator.serviceWorker?.ready.then(reg=>reg.pushManager?.getSubscription()).then(sub=>sub?.unsubscribe()).catch(()=>{});}catch{}if(uid){['notifications','bookings','read-queue','profile','owner-salons','tasks'].forEach(kind=>localStorage.removeItem(cacheKey(kind,uid)));}localStorage.removeItem('sb-wxwbxvvjsgmsrukdfmzq-auth-token');state.session=null;state.profile=null;state.ownerSalons=[];state.notifications=[];state.bookings=[];state.offlineOnly=false;$('authPanel').hidden=false;$('signedInArea').hidden=true;$('appTabBar').hidden=true;toast('Sessão removida deste dispositivo. Liga-te à Internet para voltar a entrar.');return;}try{const reg=await navigator.serviceWorker?.ready;const sub=await reg?.pushManager?.getSubscription();if(sub){await state.client.functions.invoke('manage-push-subscription',{body:{action:'remove',subscription:sub.toJSON()}}).catch(()=>{});await sub.unsubscribe();}}catch(error){console.warn('Não foi possível remover a subscrição push deste dispositivo:',error);}const {error}=await state.client.auth.signOut();if(error){toast(error.message);return;}if(uid){['notifications','bookings','read-queue','profile','owner-salons','tasks'].forEach(kind=>localStorage.removeItem(cacheKey(kind,uid)));}toast('Sessão terminada.');});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();state.installPrompt=e;$('installApp').hidden=false;});
$('installApp').addEventListener('click',async()=>{if(state.installPrompt){state.installPrompt.prompt();await state.installPrompt.userChoice;state.installPrompt=null;$('installApp').hidden=true;}else toast('No iPhone: Partilhar → Adicionar ao ecrã principal. No Android: menu do Chrome → Instalar aplicação.');});
window.addEventListener('appinstalled',()=>{$('installApp').hidden=true;toast('MOZ SALÕES instalado neste dispositivo.');});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&state.session){loadNotifications();loadBookings();}});
const systemThemeQuery=window.matchMedia?.('(prefers-color-scheme: dark)');systemThemeQuery?.addEventListener?.('change',()=>{if(readPreference('theme','system')==='system')applyGeneralPreferences();});
setAuthMode(new URLSearchParams(location.search).get('mode')==='register'?'register':'login');applyGeneralPreferences();applyAnimationPreference();init();
})();