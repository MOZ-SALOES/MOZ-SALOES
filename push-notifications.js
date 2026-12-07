(function(){
 'use strict';
 const state=()=>document.getElementById('ownerNotificationState');
 const setState=message=>{const node=state();if(node)node.textContent=message;};
 function decodeVapidKey(value){
  const padding='='.repeat((4-value.length%4)%4);
  const base64=(value+padding).replace(/-/g,'+').replace(/_/g,'/');
  const raw=atob(base64),output=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)output[i]=raw.charCodeAt(i);
  return output;
 }
 async function enable(){
  if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window)){
   setState('Este dispositivo ou navegador não suporta notificações push. Os avisos continuam disponíveis dentro da aplicação.');
   return false;
  }
  if(Notification.permission!=='granted'){
   setState('Autoriza primeiro as notificações nas definições do dispositivo.');
   return false;
  }
  const client=window.supabaseClient;
  if(!client){setState('A ligação segura ainda está a iniciar. Tenta novamente dentro de instantes.');return false;}
  const {data:sessionData,error:sessionError}=await client.auth.getSession();
  if(sessionError||!sessionData?.session?.user){setState('Entra na tua conta para associar as notificações a este dispositivo.');return false;}
  const {data:config,error:configError}=await client.functions.invoke('manage-push-subscription',{body:{action:'get-config'}});
  const publicKey=String(config?.vapidPublicKey||'').trim();
  if(configError||!publicKey){
   setState('A configuração segura do Web Push ainda não está completa no servidor. Os avisos continuam disponíveis dentro da aplicação.');
   return false;
  }
  const registration=await navigator.serviceWorker.ready;
  if(!registration.pushManager){setState('O serviço de notificações não está disponível neste navegador.');return false;}
  let subscription=await registration.pushManager.getSubscription();
  if(!subscription){
   subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decodeVapidKey(publicKey)});
  }
  const {error}=await client.functions.invoke('manage-push-subscription',{body:{action:'register',subscription:subscription.toJSON()}});
  if(error)throw error;
  setState('Notificações activadas neste dispositivo. Os novos avisos serão guardados na aplicação e enviados pelo sistema quando houver ligação.');
  return true;
 }
 window.MOZPushNotifications={enable};
 function bindAuthCleanup(){
  const client=window.supabaseClient;
  if(!client?.auth?.onAuthStateChange)return;
  client.auth.onAuthStateChange((event)=>{
   if(event==='SIGNED_OUT'&&'serviceWorker' in navigator){
    navigator.serviceWorker.ready.then(reg=>reg.pushManager?.getSubscription()).then(sub=>sub?.unsubscribe()).catch(()=>{});
   }
  });
 }
 // push-notifications.js is loaded before app.js; bind only after the main client exists.
 if(document.readyState==='complete')bindAuthCleanup();
 else window.addEventListener('load',bindAuthCleanup,{once:true});
 document.addEventListener('DOMContentLoaded',()=>{const node=state();if(node)node.textContent='Os avisos dentro da aplicação estão disponíveis. Podes activar alertas externos nas definições de notificações.';});
})();
