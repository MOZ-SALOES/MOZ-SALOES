(()=>{'use strict';
const $=id=>document.getElementById(id);
const LEAFLET_CSS='https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
const LEAFLET_JS='https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
let leafletPromise,ownerProviderType='salon';
function loadLeaflet(){
 if(window.L)return Promise.resolve(window.L);
 if(leafletPromise)return leafletPromise;
 leafletPromise=new Promise((resolve,reject)=>{
  if(!document.querySelector('link[data-moz-leaflet]')){const link=document.createElement('link');link.rel='stylesheet';link.href=LEAFLET_CSS;link.dataset.mozLeaflet='1';document.head.append(link);}
  const script=document.createElement('script');script.src=LEAFLET_JS;script.async=true;script.onload=()=>{if(window.L)resolve(window.L);else{leafletPromise=null;reject(new Error('Biblioteca do mapa indisponível.'));}};script.onerror=()=>{leafletPromise=null;reject(new Error('Não foi possível carregar o mapa. Verifica a ligação à internet e tenta novamente.'));};document.head.append(script);
 });
 return leafletPromise;
}
const configs=[
 {prefix:'provider',canvas:'providerMapCanvas',open:'providerMapOpen',gps:'providerMapGps',status:'providerMapStatus',lat:'providerLatitude',lon:'providerLongitude'},
 {prefix:'owner',canvas:'ownerMapCanvas',open:'ownerMapOpen',gps:'ownerMapGps',status:'ownerMapStatus',lat:'ownerLatitude',lon:'ownerLongitude',clear:'ownerMapClear'}
];
function coords(c){const lat=Number($(c.lat)?.value),lon=Number($(c.lon)?.value);return $(c.lat)?.value!==''&&$(c.lon)?.value!==''&&Number.isFinite(lat)&&Number.isFinite(lon)&&lat>=-90&&lat<=90&&lon>=-180&&lon<=180?{lat,lon}:null;}
function setCoords(c,lat,lon,label){
 $(c.lat).value=Number(lat).toFixed(7);$(c.lon).value=Number(lon).toFixed(7);
 if(c.marker&&c.map){c.marker.setLatLng([lat,lon]);c.marker.setOpacity(1);c.map.setView([lat,lon],16);}
 $(c.status).textContent=label||('Ponto seleccionado: '+Number(lat).toFixed(5)+', '+Number(lon).toFixed(5)+'. Guarda o formulário para publicar a localização.');
}
function initMap(c){
 if(c.map)return c.map;
 const L=window.L,el=$(c.canvas);
 c.map=L.map(el,{scrollWheelZoom:false}).setView([-18.6,35.5],5);
 L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'}).addTo(c.map);
 c.marker=L.marker([-18.6,35.5],{draggable:true}).addTo(c.map);
 c.marker.on('dragend',()=>{const p=c.marker.getLatLng();setCoords(c,p.lat,p.lng);});
 c.map.on('click',e=>setCoords(c,e.latlng.lat,e.latlng.lng));
 const p=coords(c);if(p){c.marker.setLatLng([p.lat,p.lon]);c.map.setView([p.lat,p.lon],16);}else c.marker.setOpacity(0);
 return c.map;
}
async function showMap(c){
 const box=$(c.canvas);box.hidden=false;
 try{await loadLeaflet();const map=initMap(c);requestAnimationFrame(()=>map.invalidateSize());const p=coords(c);if(p){c.marker.setOpacity(1);map.setView([p.lat,p.lon],16);}else c.marker.setOpacity(0);$(c.status).textContent='Toca no mapa para marcar o salão. Também podes arrastar o marcador para acertar o ponto.';}
 catch(error){$(c.status).textContent=error.message+' Podes tentar novamente ou usar a localização do dispositivo.';}
}
function locate(c){
 if(!navigator.geolocation){$(c.status).textContent='Este dispositivo não disponibiliza localização. Abre o mapa e marca o ponto manualmente.';return;}
 const b=$(c.gps);b.disabled=true;$(c.status).textContent='A pedir autorização para obter a localização deste dispositivo…';
 navigator.geolocation.getCurrentPosition(async pos=>{
  const {latitude,longitude}=pos.coords;setCoords(c,latitude,longitude,'Localização GPS obtida. Confirma se corresponde à entrada do salão; podes ajustar o ponto no mapa.');
  try{await loadLeaflet();$(c.canvas).hidden=false;const map=initMap(c);c.marker.setOpacity(1);map.setView([latitude,longitude],17);requestAnimationFrame(()=>map.invalidateSize());}
  catch(error){$(c.status).textContent='As coordenadas GPS foram obtidas e podem ser guardadas, mas a pré-visualização do mapa não carregou: '+error.message;}
  finally{b.disabled=false;}
 },error=>{b.disabled=false;$(c.status).textContent=error.code===1?'A autorização foi recusada. Podes marcar manualmente no mapa.':'Não foi possível obter a localização. Confirma o GPS e tenta novamente.';},{enableHighAccuracy:true,timeout:15000,maximumAge:60000});
}
configs.forEach(c=>{
 const open=$(c.open),gps=$(c.gps);if(open)open.addEventListener('click',()=>showMap(c));if(gps)gps.addEventListener('click',()=>locate(c));
 if(c.clear)$(c.clear).addEventListener('click',()=>{$(c.lat).value='';$(c.lon).value='';if(c.marker)c.marker.setOpacity(0);$(c.status).textContent='Ponto exacto removido. O endereço textual continua disponível.';});
});
function updateProviderMapVisibility(){const c=configs[0],privateHome=$('providerType')?.value==='independent'&&$('providerServiceMode')?.value==='home',wrap=$('providerMapWrap');if(wrap)wrap.hidden=privateHome;if(privateHome){$(c.lat).value='';$(c.lon).value='';if(c.marker)c.marker.setOpacity(0);$(c.status).textContent='A localização exacta não é publicada para profissionais que atendem ao domicílio. Indica apenas a zona geral de atendimento.';}}
$('providerType')?.addEventListener('change',updateProviderMapVisibility);
$('providerServiceMode')?.addEventListener('change',updateProviderMapVisibility);
updateProviderMapVisibility();
function updateOwnerMapVisibility(providerType,serviceMode){const c=configs[1],wrap=document.querySelector('[aria-labelledby="ownerMapTitle"]'),privateHome=providerType==='independent'&&serviceMode==='home';if(wrap)wrap.hidden=privateHome;if(privateHome){$(c.lat).value='';$(c.lon).value='';if(c.marker)c.marker.setOpacity(0);$(c.status).textContent='A localização exacta fica oculta para profissionais que atendem ao domicílio. Mantém apenas a zona geral de atendimento.';}}
$('ownerProfileMode')?.addEventListener('change',()=>updateOwnerMapVisibility(ownerProviderType,$('ownerProfileMode').value));
document.addEventListener('moz:profile-location-loaded',event=>{
 const detail=event.detail||{},c=configs[1];ownerProviderType=detail.providerType||'salon';$(c.lat).value=detail.latitude??'';$(c.lon).value=detail.longitude??'';updateOwnerMapVisibility(ownerProviderType,detail.serviceMode||'at_location');
 const p=coords(c);$(c.status).textContent=p?'Ponto guardado: '+p.lat.toFixed(5)+', '+p.lon.toFixed(5)+'. Podes ajustá-lo no mapa.':'Sem ponto exacto guardado. O endereço textual continua disponível.';
 if(c.map){if(p){c.marker.setOpacity(1);c.marker.setLatLng([p.lat,p.lon]);c.map.setView([p.lat,p.lon],16);}else c.marker.setOpacity(0);}
});
})();