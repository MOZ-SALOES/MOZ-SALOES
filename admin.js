(()=>{'use strict';
const db=window.supabaseClient||window.supabase.createClient('https://wxwbxvvjsgmsrukdfmzq.supabase.co','sb_publishable_W7Kyr0OpmOnGqApgnK8Oyg_uyT7RiXB');
const root=document.getElementById('adminApp');if(!root)return;
const tabs=[['home','Resumo'],['notifications','Notificações'],['salons','Salões'],['users','Utilizadores'],['categories','Categorias'],['services','Serviços'],['reviews','Avaliações'],['reports','Denúncias'],['messages','Mensagens'],['settings','Configurações'],['logs','Actividades']];
const names={profiles:'users',salons:'salons',salon_images:'salons',categories:'categories',services:'services',reviews:'reviews',reports:'reports',inquiries:'messages',admin_settings:'settings',audit_logs:'logs',admin_notifications:'notifications'};
const tables=Object.keys(names),data={},state={tab:'home',user:null,attention:null};
let adminRealtimeChannel=null,adminRealtimeTimer=null,adminPollTimer=null;\nconst adminSeenNotificationIds=new Set();let adminNotificationBaseline=false;
function adminAnimationsEnabled(){return localStorage.getItem('moz-admin:animations:v1:'+ (state.user?.id||'guest'))!=='false';}
function animateAdminAttention(){
 if(!adminAnimationsEnabled())return;
 const bell=$('.p-bell'),nav=root.querySelector('[data-tab="notifications"]');
 [bell,nav].filter(Boolean).forEach(node=>{node.classList.remove('p-attention');void node.offsetWidth;node.classList.add('p-attention');});
 const banner=$('adminAttentionBanner');
 if(banner){banner.textContent=state.attention?.title||'Nova actividade administrativa';banner.hidden=false;banner.classList.remove('p-banner-arrival');void banner.offsetWidth;banner.classList.add('p-banner-arrival');}
 state.attention=null;
}
async function refreshAdminNotifications(){
 if(!state.user||!navigator.onLine)return;
 const {data:rows,error}=await db.from('admin_notifications').select('*').eq('recipient_id',state.user.id).order('created_at',{ascending:false}).limit(100);
 if(error){console.warn('Não foi possível actualizar as notificações administrativas:',error);return;}
 const notices=rows||[];
 if(!adminNotificationBaseline){
  notices.forEach(n=>adminSeenNotificationIds.add(n.id));adminNotificationBaseline=true;
  data.admin_notifications=notices;return;
 }
 const incoming=notices.filter(n=>n.id&&!adminSeenNotificationIds.has(n.id)&&!n.read_at);
 notices.forEach(n=>adminSeenNotificationIds.add(n.id));
 data.admin_notifications=notices;
 if(incoming.length){
  state.attention={title:incoming[0].title||'Nova actividade administrativa',type:incoming[0].notification_type||''};
  render();animateAdminAttention();
  if(document.hidden&&'Notification' in window&&Notification.permission==='granted'){
   incoming.slice(0,3).forEach(n=>{try{new Notification(n.title||'MOZ SALÕES — Nova notificação',{body:n.message||'Tens uma nova actividade para consultar.'});}catch{}});
  }
 }else if(state.tab==='notifications'){render();}
}
function startAdminNotificationPolling(){
 if(adminPollTimer)clearInterval(adminPollTimer);
 adminPollTimer=setInterval(()=>refreshAdminNotifications().catch(error=>console.warn('Verificação de notificações administrativas:',error)),12000);
}
function scheduleAdminRealtimeReload(payload){
 clearTimeout(adminRealtimeTimer);
 adminRealtimeTimer=setTimeout(()=>{
  if(payload?.table==='admin_notifications')refreshAdminNotifications().catch(error=>console.warn('Notificações administrativas:',error));
  else load().catch(error=>console.warn('Actualização administrativa:',error));
 },250);
}
function connectAdminRealtime(){
 if(adminRealtimeChannel)return;
 let channel=db.channel('moz-saloes-admin-live');
 tables.forEach(table=>{
  channel=channel.on('postgres_changes',{event:'*',schema:'public',table},scheduleAdminRealtimeReload);
 });
 adminRealtimeChannel=channel.subscribe(status=>{
  if(status==='CHANNEL_ERROR'||status==='TIMED_OUT')console.warn('Sincronização administrativa em tempo real indisponível:',status);
 });
}

const $=id=>root.querySelector('#'+id), esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>Number(v||0).toLocaleString('pt-MZ',{minimumFractionDigits:2,maximumFractionDigits:2})+' MT';
const dt=v=>v?new Date(v).toLocaleDateString('pt-MZ'):'—';
const pill=v=>'<span class="p-pill">'+esc(v||'—')+'</span>';
const list=t=>data[t]||[];
const unreadCount=()=>list('admin_notifications').filter(n=>!n.read_at).length;
function adminSalonVisual(s){
 const row=list('salon_images').find(x=>x.salon_id===s.id&&x.image_path);
 if(row){const src=/^https?:\/\//i.test(row.image_path)?row.image_path:db.storage.from('salon-images').getPublicUrl(row.image_path).data.publicUrl;return '<img class="p-salon-thumb" src="'+esc(src)+'" alt="Fotografia de '+esc(s.name)+'">';}
 let h=0;for(const ch of String(s.slug||s.name||''))h=(h*31+ch.charCodeAt(0))>>>0;
 const palettes=[['#142b55','#d9b56d'],['#3b244e','#e8b7ca'],['#174b49','#b6d9c6'],['#50312a','#e6c39b'],['#283b63','#b7c7e8']],c=palettes[h%5];
 const barber=/barber|barbearia|mancave|gentleman|tchetcho|clays|ctrl|zizou/i.test(s.slug||s.name||''),n=esc(s.name).slice(0,30);
 const art=barber?'<path d="M28 20v38M43 20v38" stroke="#fff" stroke-width="6"/><path d="M28 24l15 8-15 8 15 8-15 8" stroke="#d85c56" stroke-width="5" fill="none"/>':'<circle cx="36" cy="34" r="18" fill="#e9bd9b"/><path d="M18 33c-2-24 35-30 39 0-12-11-27-13-39 0z" fill="#2b1d26"/>';
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 64"><rect width="72" height="64" rx="8" fill="'+c[0]+'"/><circle cx="36" cy="32" r="27" fill="'+c[1]+'" opacity=".35"/>'+art+'</svg>';
 return '<div class="p-salon-illustration"><img src="data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(svg)+'" alt="Ilustração de '+n+'"><small>Ilustração</small></div>';
}
function notice(t,err=false){const n=$('notice');if(n){n.textContent=t;n.className='p-notice '+(err?'bad':'good');n.hidden=false;}}
async function audit(action,table,id,details={}){await db.from('audit_logs').insert({actor_id:state.user?.id,action,entity_type:table,entity_id:id,details});}
async function fetchAllRows(t){let rows=[],from=0;while(true){const r=await db.from(t).select('*').order('created_at',{ascending:false}).range(from,from+999);if(r.error)throw r.error;rows=rows.concat(r.data||[]);if(!r.data||r.data.length<1000)break;from+=1000;}return rows;}
async function load(){const r=await Promise.all(tables.map(async t=>{if(t==='payments'||t==='payment_events'){try{return {data:await fetchAllRows(t),error:null};}catch(error){return {data:null,error};}}const query=db.from(t).select('*');return (t==='admin_notifications'?query.order('created_at',{ascending:false}):query).limit(500);}));const failed=r.map((x,i)=>x.error?{table:tables[i],error:x.error}:null).filter(Boolean);if(failed.length){const detail=failed.map(x=>x.table+': '+x.error.message).join(' | ');notice('Não foi possível carregar os dados administrativos. '+detail,true);throw new Error(detail);}r.forEach((x,i)=>data[tables[i]]=x.data||[]);render();}
const table=(heads,body)=>'<div class="p-table"><table><thead><tr>'+heads.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table></div>';
const empty=t=>'<div class="p-empty">'+t+'</div>';
const stat=(a,b,c)=>'<article class="p-stat"><small>'+a+'</small><strong>'+b+'</strong><span>'+c+'</span></article>';
function home(){const s=list('salons'),u=list('profiles'),timed=s.filter(x=>x.status==='active'&&x.publication_expires_at);return '<div class="p-stats">'+stat('Perfis registados',s.length,'Salões e profissionais independentes')+stat('Aguardam aprovação',s.filter(x=>x.status==='pending').length,'Requerem análise')+stat('Perfis publicados',s.filter(x=>x.status==='active').length,'Salões e profissionais disponíveis gratuitamente')+stat('Utilizadores',u.length,'Contas registadas')+'</div><div class="p-box"><h3>Publicações gratuitas</h3><p class="p-muted">'+timed.length+' salão(ões) publicados ainda têm uma data antiga de expiração.</p><button data-do="free-all">Retirar prazos de todos os salões publicados</button></div><div class="p-box"><h3>Registos recentes</h3>'+table(['Salão','Província','Estado','Data'],s.slice(0,8).map(x=>'<tr><td>'+esc(x.name)+'</td><td>'+esc(x.province)+'</td><td>'+pill(x.status)+'</td><td>'+dt(x.created_at)+'</td></tr>').join(''))+'</div><div class="p-note">O directório é gratuito. Aprova salões e profissionais independentes depois de verificar as informações. Não são cobradas taxas de publicação.</div>';}
function salons(){const q=($('filter')?.value||'').toLowerCase(),a=list('salons').filter(x=>[x.name,x.province,x.district,x.city,x.neighborhood,x.service_areas].join(' ').toLowerCase().includes(q));return '<input class="p-filter" id="filter" placeholder="Pesquisar salão, profissional ou localidade…" value="'+esc(q)+'">'+(a.length?table(['Tipo / Contacto','Localização e atendimento','Estado','Verificado','Acções'],a.map(x=>'<tr><td>'+adminSalonVisual(x)+'<b>'+esc(x.name)+'</b><small>'+esc(x.provider_type==='independent'?'Profissional independente':'Salão')+' · '+esc(x.phone||x.whatsapp||'')+'</small></td><td>'+esc([x.neighborhood,x.city,x.district,x.province].filter(Boolean).join(', '))+'<small>'+esc(x.provider_type==='independent'?({at_location:'No próprio local: '+(x.service_address||'morada a confirmar'),home:'Ao domicílio: '+(x.service_areas||'zonas a confirmar'),both:'Local: '+(x.service_address||'a confirmar')+' · Domicílio: '+(x.service_areas||'a confirmar')}[x.service_mode]||''):'')+'</small></td><td>'+pill(x.status)+'</td><td>'+pill(x.verified?'Sim':'Não')+'</td><td class="p-actions">'+(x.status!=='active'?'<button data-do="salon" data-id="'+x.id+'" data-val="active">Aprovar gratuitamente</button>':'<button data-do="salon" data-id="'+x.id+'" data-val="suspended">Suspender</button>')+'<button data-do="salon" data-id="'+x.id+'" data-val="rejected">Rejeitar</button><button data-do="verify" data-id="'+x.id+'" data-val="'+(!x.verified)+'">'+(x.verified?'Retirar selo':'Verificar')+'</button></td></tr>').join('')):empty('Ainda não existem registos.'));}
function users(){return table(['Nome / Email','Telefone','Função','Acção'],list('profiles').map(x=>'<tr><td><b>'+esc(x.full_name)+'</b><small>'+esc(x.email)+'</small></td><td>'+esc(x.phone||'—')+'</td><td>'+pill(x.role)+'</td><td>'+(x.id===state.user?.id?'Conta actual':'<select data-role="'+x.id+'"><option value="customer" '+(x.role==='customer'?'selected':'')+'>Cliente</option><option value="owner" '+(x.role==='owner'?'selected':'')+'>Proprietário</option><option value="admin" '+(x.role==='admin'?'selected':'')+'>Administrador</option></select><button data-do="role" data-id="'+x.id+'">Guardar</button>')+'</td></tr>').join(''));}
function categories(){return '<form id="catForm" class="p-form"><input name="name" placeholder="Nome da categoria" required><input name="description" placeholder="Descrição"><button>Adicionar</button></form>'+table(['Categoria','Estado','Acção'],list('categories').map(x=>'<tr><td>'+esc(x.name)+'</td><td>'+pill(x.active?'activa':'inactiva')+'</td><td><button data-do="cat" data-id="'+x.id+'" data-val="'+(!x.active)+'">'+(x.active?'Desactivar':'Activar')+'</button></td></tr>').join(''));}
function services(){return table(['Serviço','Salão','Preço','Estado','Acção'],list('services').map(x=>'<tr><td>'+esc(x.name)+'</td><td>'+esc(list('salons').find(s=>s.id===x.salon_id)?.name||'—')+'</td><td>'+(x.price_mzn==null?'Sob consulta':money(x.price_mzn))+'</td><td>'+pill(x.active?'activo':'inactivo')+'</td><td><button data-do="service" data-id="'+x.id+'" data-val="'+(!x.active)+'">'+(x.active?'Ocultar':'Activar')+'</button></td></tr>').join(''));}
function reviews(){return table(['Salão','Nota','Comentário','Estado','Acção'],list('reviews').map(x=>'<tr><td>'+esc(list('salons').find(s=>s.id===x.salon_id)?.name||'—')+'</td><td>'+x.rating+'/5</td><td>'+esc(x.comment||'—')+'</td><td>'+pill(x.status)+'</td><td><select data-review="'+x.id+'"><option value="pending">Pendente</option><option value="published">Publicar</option><option value="hidden">Ocultar</option></select><button data-do="review" data-id="'+x.id+'">Guardar</button></td></tr>').join(''));}
function reports(){return table(['Motivo','Detalhes','Data','Estado','Acção'],list('reports').map(x=>'<tr><td>'+esc(x.reason)+'</td><td>'+esc(x.details||'—')+'</td><td>'+dt(x.created_at)+'</td><td>'+pill(x.status)+'</td><td><select data-report="'+x.id+'"><option value="open">Aberta</option><option value="reviewing">Em análise</option><option value="resolved">Resolvida</option><option value="dismissed">Arquivada</option></select><button data-do="report" data-id="'+x.id+'">Guardar</button></td></tr>').join(''));}
function messages(){return table(['Data','Salão','Cliente','Telefone','Mensagem'],list('inquiries').map(x=>'<tr><td>'+dt(x.created_at)+'</td><td>'+esc(list('salons').find(s=>s.id===x.salon_id)?.name||'—')+'</td><td>'+esc(x.customer_name||'—')+'</td><td>'+esc(x.customer_phone||'—')+'</td><td>'+esc(x.message||'—')+'</td></tr>').join(''));}
function settings(){const get=k=>list('admin_settings').find(x=>x.key===k)?.value;return '<div class="p-box"><h3>Preferências do painel</h3><label class="p-motion-setting"><span><b>Animações e alertas visuais</b><small>Destaca novas notificações, inscrições, marcações e actividades administrativas.</small></span><input id="adminAnimationsToggle" type="checkbox" '+(adminAnimationsEnabled()?'checked':'')+'></label><p class="p-muted">Esta preferência é guardada neste dispositivo e não altera as definições do site nem do aplicativo.</p></div><div class="p-box"><label>Nome da plataforma <input id="platformName" value="'+esc(get('platform_name')||'MOZ SALÕES')+'"></label><button data-do="setting-name">Guardar nome</button></div><div class="p-note">O MOZ SALÕES funciona gratuitamente nesta fase. Não existem cobranças nem levantamentos na plataforma.</div>'; }
function logs(){return table(['Data','Acção','Secção','Detalhes'],list('audit_logs').slice(0,150).map(x=>'<tr><td>'+dt(x.created_at)+'</td><td>'+esc(x.action)+'</td><td>'+esc(x.entity_type||'—')+'</td><td>'+esc(JSON.stringify(x.details||{}))+'</td></tr>').join(''));}
function notifications(){const a=list('admin_notifications');return '<div class="p-box"><div class="p-notification-tools"><b>'+unreadCount()+' notificação(ões) por ler</b><div><button data-do="enable-browser-notifications">Activar alertas neste dispositivo</button> <button data-do="mark-all-read">Marcar todas como lidas</button></div></div><p class="p-muted">As notificações ficam guardadas na base de dados mesmo quando estás sem Internet. Ao reconectar, esta lista é sincronizada automaticamente.</p></div>'+(a.length?table(['Notificação','Tipo','Data','Estado','Acção'],a.map(x=>'<tr><td><b>'+esc(x.title)+'</b><small>'+esc(x.message)+'</small></td><td>'+pill(({user_registered:'Novo utilizador',salon_registered:'Nova inscrição',service_added:'Novo serviço',appointment_new:'Nova marcação',appointment_accepted:'Marcação aceite',appointment_rejected:'Marcação recusada'}[x.notification_type]||x.notification_type))+'</td><td>'+dt(x.created_at)+'</td><td>'+pill(x.read_at?'Lida':'Por ler')+'</td><td><button data-do="mark-read" data-id="'+x.id+'" '+(x.read_at?'disabled':'')+'>Marcar lida</button> <button data-do="delete-notification" data-id="'+x.id+'">Eliminar</button></td></tr>').join('')):empty('Ainda não existem notificações.'));}
const renderers={home,notifications,salons,users,categories,services,reviews,reports,messages,settings,logs};
function render(){const t=tabs.find(x=>x[0]===state.tab)||tabs[0];root.innerHTML='<style>'+css+'</style><div class="p-shell"><aside class="p-side"><b>MOZ SALÕES <small>ADMINISTRAÇÃO</small></b><nav>'+tabs.map(x=>'<button data-tab="'+x[0]+'" class="'+(x[0]===state.tab?'on':'')+'">'+x[1]+'</button>').join('')+'</nav><small class="p-user">'+esc(state.user?.email||'')+'</small></aside><section class="p-main"><div class="p-head"><div><small>PAINEL ADMINISTRATIVO</small><h2>'+t[1]+'</h2></div><div class="p-head-actions"><button data-do="open-notifications" class="p-bell" aria-label="Abrir notificações">🔔 Notificações <span>'+unreadCount()+'</span></button><button data-do="refresh">Actualizar</button> <button id="pLogout">Terminar sessão</button></div></div><div id="adminAttentionBanner" class="p-attention-banner" hidden></div><div id="notice" hidden></div><div class="p-body">'+(renderers[state.tab]||home)()+'</div></section></div>';

 root.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{state.tab=b.dataset.tab;render();});
 root.querySelectorAll('[data-do]').forEach(b=>b.onclick=()=>act(b.dataset.do,b.dataset));
 $('pLogout').onclick=()=>db.auth.signOut();
 const motionToggle=$('adminAnimationsToggle');if(motionToggle)motionToggle.onchange=()=>{localStorage.setItem('moz-admin:animations:v1:'+state.user.id,String(motionToggle.checked));if(motionToggle.checked){state.attention={title:'Animações activadas'};animateAdminAttention();}else{root.querySelectorAll('.p-attention,.p-banner-arrival').forEach(n=>n.classList.remove('p-attention','p-banner-arrival'));const banner=$('adminAttentionBanner');if(banner)banner.hidden=true;}};
 const filter=$('filter');if(filter)filter.oninput=()=>{const v=filter.value,pos=filter.selectionStart;render();$('filter').value=v;$('filter').focus();$('filter').setSelectionRange(pos,pos);};
 const cf=$('catForm');if(cf)cf.onsubmit=createCategory;
}
async function upd(t,id,v,a){const r=await db.from(t).update(v).eq('id',id);if(r.error){notice(r.error.message,true);return;}await audit(a,t,id,v);await load();notice('Alteração guardada.');}
async function act(a,d){if(a==='open-notifications'){state.tab='notifications';render();return;}
 if(a==='enable-browser-notifications'){
  if(!('Notification' in window)){notice('Este navegador não suporta alertas do sistema.',true);return;}
  const permission=await Notification.requestPermission();
  if(permission!=='granted'){notice('A permissão para notificações não foi concedida.',true);return;}
  if(!window.MOZPushNotifications?.enable){notice('O módulo de notificações Push não está disponível. Actualize a página e tente novamente.',true);return;}
  try{
   const enabled=await window.MOZPushNotifications.enable();
   notice(enabled?'Notificações Push activadas neste dispositivo.':'A permissão foi concedida, mas não foi possível registar este dispositivo para notificações Push.',!enabled);
  }catch(error){notice(error?.message||'Não foi possível activar as notificações Push.',true);}
  return;
 }
 if(a==='mark-read'){const r=await db.from('admin_notifications').update({read_at:new Date().toISOString()}).eq('id',d.id).eq('recipient_id',state.user.id);if(r.error){notice(r.error.message,true);return;}await load();state.tab='notifications';render();return;}
 if(a==='mark-all-read'){const r=await db.from('admin_notifications').update({read_at:new Date().toISOString()}).eq('recipient_id',state.user.id).is('read_at',null);if(r.error){notice(r.error.message,true);return;}await load();state.tab='notifications';render();notice('Todas as notificações foram marcadas como lidas.');return;}
 if(a==='delete-notification'){if(!confirm('Eliminar esta notificação?'))return;const r=await db.from('admin_notifications').delete().eq('id',d.id).eq('recipient_id',state.user.id);if(r.error){notice(r.error.message,true);return;}await load();state.tab='notifications';render();return;}
 if(a==='refresh'){await load();notice('Dados actualizados.');return;}
 if(a==='free-all'){const count=list('salons').filter(x=>x.status==='active'&&x.publication_expires_at).length;if(!count){notice('Todos os salões publicados já estão sem prazo de expiração.');return;}if(!confirm('Queres retirar o prazo de expiração dos '+count+' salões publicados? A publicação continuará gratuita e sem data de fim.'))return;const result=await db.from('salons').update({publication_expires_at:null}).eq('status','active').not('publication_expires_at','is',null);if(result.error){notice('Não foi possível actualizar os prazos: '+result.error.message,true);return;}await audit('free_publication_made_permanent','salons',null,{count});await load();notice('Os salões publicados ficaram sem prazo de expiração.');return;}
 if(a==='salon'){if(!confirm(d.val==='active'?'Confirmas a aprovação gratuita deste salão?':'Confirmas esta alteração do estado do salão?'))return;await upd('salons',d.id,d.val==='active'?{status:'active',publication_expires_at:null}:{status:d.val},d.val==='active'?'salon_approved_free':'salon_status_changed');}
 if(a==='verify'){await upd('salons',d.id,{verified:d.val==='true'},'salon_verification_changed');}
 if(a==='cat')await upd('categories',d.id,{active:d.val==='true'},'category_status_changed');
 if(a==='service')await upd('services',d.id,{active:d.val==='true'},'service_status_changed');
 if(a==='role'){const v=root.querySelector('[data-role="'+d.id+'"]').value;if(confirm('Confirmas a alteração da função?'))await upd('profiles',d.id,{role:v},'user_role_changed');}
 if(a==='review')await upd('reviews',d.id,{status:root.querySelector('[data-review="'+d.id+'"]').value},'review_moderated');
 if(a==='report')await upd('reports',d.id,{status:root.querySelector('[data-report="'+d.id+'"]').value},'report_status_changed');
 if(a==='setting-name'){await setting('platform_name',$('platformName').value.trim());}
}

async function setting(key,value){const r=await db.from('admin_settings').upsert({key,value,updated_at:new Date().toISOString()},{onConflict:'key'});if(r.error)notice(r.error.message,true);else{await audit('setting_updated','admin_settings',null,{key,value});await load();notice('Configuração guardada.');}}
async function createCategory(e){e.preventDefault();const f=new FormData(e.target),name=String(f.get('name')).trim(),slug=name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');const r=await db.from('categories').insert({name,slug,description:String(f.get('description')||''),sort_order:list('categories').length+1});if(r.error){notice(r.error.message,true);return;}await audit('category_created','categories',null,{name});await load();notice('Categoria criada.');}
const css=".p-shell{display:grid;grid-template-columns:220px minmax(0,1fr);background:#f4f7fb;border:1px solid #dce4ef;border-radius:16px;overflow:hidden;min-height:650px;color:#17233b}.p-side{background:#102b63;color:white;padding:16px 11px;display:flex;flex-direction:column;gap:16px}.p-side>b{font-size:17px;padding:7px}.p-side small{display:block;color:#b9d9ff;font-size:9px;letter-spacing:1px}.p-side nav{display:grid;gap:4px}.p-side nav button{border:0;background:transparent;color:#dce8fa;text-align:left;padding:10px;border-radius:8px;font-size:12px;font-weight:700}.p-side nav button.on,.p-side nav button:hover{background:#ffffff25;color:white}.p-user{margin-top:auto;overflow-wrap:anywhere}.p-main{padding:18px;min-width:0}.p-head{display:flex;justify-content:space-between;align-items:center;gap:12px;border-bottom:1px solid #dce4ef;padding-bottom:14px}.p-head-actions{display:flex;align-items:center;gap:7px;flex-wrap:wrap}.p-bell{background:#eaf1fb!important;color:#173d70!important}.p-bell span{display:inline-grid;place-items:center;min-width:20px;height:20px;padding:0 5px;margin-left:4px;border-radius:20px;background:#d83c3c;color:#fff;font-size:10px}.p-notification-tools{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}.p-notification-tools button{border:0;border-radius:7px;background:#1761b1;color:#fff;padding:8px 10px;font-size:11px;font-weight:700}.p-notification-tools button+button{margin-left:5px}.p-head small{color:#718096;font-size:9px;letter-spacing:1px}.p-head h2{margin:5px 0;color:#102b63}.p-head button,.p-form button,.p-table button,.p-box button{border:0;border-radius:7px;background:#1761b1;color:white;padding:8px 10px;font-size:11px;font-weight:700}.p-body{padding-top:16px}.p-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.p-stat,.p-box{background:white;border:1px solid #e1e7f0;border-radius:11px;padding:14px}.p-stat small,.p-stat span{display:block;color:#728198;font-size:11px}.p-stat strong{display:block;font-size:22px;color:#102b63;margin:8px 0}.p-box{margin-top:13px}.p-box h3{font-size:15px;color:#102b63;margin:0 0 10px}.p-table{overflow-x:auto;background:white;border:1px solid #e1e7f0;border-radius:10px;margin-top:12px}.p-table table{border-collapse:collapse;width:100%;min-width:650px;font-size:12px}.p-table th{text-align:left;background:#f7f9fc;color:#66768d;font-size:10px;padding:11px;white-space:nowrap}.p-table td{padding:11px;border-top:1px solid #edf0f5;vertical-align:middle}.p-table td small{display:block;color:#8290a3;margin-top:3px}.p-salon-thumb,.p-salon-illustration img{width:74px;height:56px;object-fit:cover;border-radius:7px;display:inline-block;vertical-align:middle;margin-right:9px}.p-salon-illustration{display:inline-flex;align-items:center;gap:4px;vertical-align:middle;margin-right:8px}.p-salon-illustration small{font-size:9px;color:#718096}.p-table select,.p-filter,.p-form input,.p-form select,.p-box input:not([type=checkbox]){padding:9px;border:1px solid #d8e1ed;border-radius:7px;font:inherit;font-size:12px;max-width:180px}.p-table button{margin:2px;background:#eaf1fb;color:#24558e}.p-actions{min-width:200px}.p-form{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}.p-form input{flex:1 1 130px}.p-form button{background:#1761b1}.p-filter{width:min(100%,360px);margin-bottom:8px}.p-pill{background:#eaf1fb;color:#24558e;border-radius:30px;padding:4px 8px;font-size:10px}.p-empty{padding:25px;text-align:center;background:white;border:1px dashed #cbd5e1;border-radius:10px;color:#718096}.p-note{padding:12px;background:#edf4ff;border-radius:9px;color:#244b79;font-size:12px;line-height:1.5;margin:10px 0}.p-muted{color:#728198;font-size:11px}.p-notice{padding:10px;border-radius:8px;margin-top:10px;font-size:12px}.p-notice.good{background:#e7f7ee;color:#17623b}.p-notice.bad{background:#ffeded;color:#a12a2a}.p-box label{display:block;margin:10px 0;font-size:12px}.p-box hr{border:0;border-top:1px solid #eee;margin:14px 0}@media(max-width:850px){.p-shell{grid-template-columns:1fr}.p-side{padding:10px}.p-side nav{display:flex;overflow-x:auto}.p-side nav button{white-space:nowrap}.p-user{display:none}.p-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.p-main{padding:12px}}@media(max-width:500px){.p-head{align-items:flex-start;flex-direction:column}.p-head-actions{width:100%}.p-stats{gap:7px}.p-stat{padding:10px}.p-stat strong{font-size:18px}.p-form{display:grid}.p-form input,.p-form select{max-width:none;width:100%}}.p-attention{animation:adminBellPulse 1s ease-in-out 2}.p-attention-banner{margin-top:12px;padding:12px 14px;border-radius:10px;background:#fff2cf;border:1px solid #f1ca70;color:#674500;font-weight:800;font-size:13px}.p-banner-arrival{animation:adminBannerIn .55s cubic-bezier(.2,.85,.25,1) both}.p-motion-setting{display:flex!important;align-items:center;justify-content:space-between;gap:14px;padding:12px 0}.p-motion-setting span{display:grid;gap:4px}.p-motion-setting small{color:#718096;line-height:1.4}.p-motion-setting input{width:22px;height:22px;accent-color:#1761b1}@keyframes adminBellPulse{0%,100%{transform:scale(1);box-shadow:0 0 0 0 #1761b100}25%{transform:scale(1.12);box-shadow:0 0 0 8px #1761b133}55%{transform:scale(.96);box-shadow:0 0 0 3px #1761b122}}@keyframes adminBannerIn{from{opacity:0;transform:translateY(-10px)}to{opacity:1;transform:translateY(0)}}@media(prefers-reduced-motion:reduce){.p-attention,.p-banner-arrival{animation:none!important}}@media(max-width:500px){.p-motion-setting{align-items:flex-start}}";
window.initAdminPanel=async()=>{
 if(state.loading)return;state.loading=true;
 try{
  const {data:u,error:authError}=await db.auth.getUser();
  if(authError||!u?.user)throw new Error('Sessão administrativa não autenticada.');
  const {data:profile,error:profileError}=await db.from('profiles').select('email,role').eq('id',u.user.id).maybeSingle();
  if(profileError)throw profileError;
  if(profile?.role!=='admin'||String(profile?.email||'').toLowerCase()!==String(u.user.email||'').toLowerCase()){
   root.innerHTML='<div class="p-empty">Acesso recusado. Esta área é exclusiva da conta administrativa autorizada.</div>';return;
  }
  state.user=u.user;await load();await refreshAdminNotifications();startAdminNotificationPolling();connectAdminRealtime();
 }catch(error){
  root.innerHTML='<div class="p-empty">Não foi possível abrir o painel administrativo. '+esc(error.message||'Erro de autorização ou ligação')+'<br>Actualiza a página e tenta novamente.</div>';
 }finally{state.loading=false;}
};
window.addEventListener('moz-admin-ready',window.initAdminPanel);
window.addEventListener('online',()=>{if(state.user){load().then(()=>{if(!adminRealtimeChannel)connectAdminRealtime();}).catch(error=>console.warn('Sincronização após reconexão:',error));}});
render();
if(window.mozAdminReady)window.initAdminPanel();
})();