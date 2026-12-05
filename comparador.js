/* Comparador MOZ SALÕES: comparação lado a lado e links partilháveis. */
(function(){
 'use strict';
 const selected=new Set(),tray=document.createElement('div'),modal=document.createElement('div');
 let lastTrigger=null;
 tray.id='mozCompareTray';tray.hidden=true;tray.setAttribute('role','region');tray.setAttribute('aria-live','polite');
 tray.innerHTML='<div><strong id="mozCompareCount">0 de 3 salões seleccionados</strong><small>Compara os mesmos serviços, preços e localização</small></div><div class="moz-compare-actions"><button type="button" class="btn" id="mozCompareOpen">Comparar</button><button type="button" class="btn" id="mozCompareClear">Limpar</button></div>';
 modal.id='mozCompareModal';modal.innerHTML='<section id="mozCompareDialog" role="dialog" aria-modal="true" aria-labelledby="mozCompareTitle" aria-describedby="mozCompareDescription"><button type="button" class="compare-close" id="mozCompareClose">Fechar ✕</button><button type="button" class="btn" id="mozCompareShare">Partilhar comparação</button><h2 id="mozCompareTitle">Comparação de salões</h2><p id="mozCompareDescription" class="muted">Compara os valores publicados para o mesmo serviço. A comparação não confirma disponibilidade nem substitui a confirmação do preço final.</p><div id="mozCompareCards" class="moz-compare-grid"></div></section>';
 document.body.append(tray,modal);
 const byId=id=>document.getElementById(id);
 const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
 const normalize=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt').trim();
 const money=value=>Number(value).toLocaleString('pt-MZ',{maximumFractionDigits:2})+' MT';
 function close(){
  modal.classList.remove('is-open');document.body.style.overflow='';
  if(lastTrigger?.isConnected)lastTrigger.focus();
 }
 function update(){
  const empty=selected.size===0;
  if(tray.hidden!==empty)tray.hidden=empty;
  const count=selected.size+' de 3 salões seleccionados';
  if(byId('mozCompareCount').textContent!==count)byId('mozCompareCount').textContent=count;
  document.querySelectorAll('[data-compare-salon]').forEach(button=>{
   const active=selected.has(String(button.dataset.compareSalon));
   button.setAttribute('aria-pressed',String(active));
   const label=active?'✓ A comparar':'＋ Comparar';
   if(button.textContent!==label)button.textContent=label;
  });
 }
 function serviceMatrix(salons){
  const matrix=new Map();
  salons.forEach(salon=>{
   const entries=window.mozCompareContext.uniquePublishedServices(window.mozCompareContext.getServices().filter(service=>service.salon_id===salon.id));
   entries.forEach(service=>{
    const key=normalize(service.name);
    if(!key)return;
    if(!matrix.has(key))matrix.set(key,{name:String(service.name).trim(),bySalon:new Map()});
    const row=matrix.get(key),values=row.bySalon.get(salon.id)||[];
    values.push(service.price_mzn===null||service.price_mzn===undefined||service.price_mzn===''?null:Number(service.price_mzn));
    row.bySalon.set(salon.id,values);
   });
  });
  return [...matrix.values()].sort((a,b)=>a.name.localeCompare(b.name,'pt'));
 }
 function cellFor(values,lowest){
  if(!values)return '<span class="moz-compare-missing">Não publicado</span>';
  const numeric=values.filter(value=>Number.isFinite(value)&&value>=0);
  if(!numeric.length)return '<span class="moz-compare-quote">Sob consulta</span>';
  const min=Math.min(...numeric),multiple=new Set(numeric).size>1;
  return '<strong class="'+(min===lowest?'moz-compare-lowest':'')+'">'+(multiple?'A partir de ':'')+money(min)+'</strong>'+(multiple?'<small class="moz-compare-cell-note">Menor de '+numeric.length+' preços publicados</small>':'');
 }
 function open(){
  const salons=[...selected].map(id=>window.mozCompareContext.getSalons().find(salon=>String(salon.id)===id)).filter(Boolean);
  if(!salons.length)return;
  const rows=serviceMatrix(salons);
  const headers=salons.map(salon=>'<th scope="col"><strong>'+esc(salon.name)+'</strong><small>'+esc([salon.neighborhood,salon.district,salon.province].filter(Boolean).join(', ')||'Localização não indicada')+'</small></th>').join('');
  const body=rows.map(row=>{
   const prices=salons.flatMap(salon=>(row.bySalon.get(salon.id)||[]).filter(value=>Number.isFinite(value)&&value>=0));
   const lowest=prices.length?Math.min(...prices):null;
   return '<tr><th scope="row">'+esc(row.name)+'</th>'+salons.map(salon=>'<td>'+cellFor(row.bySalon.get(salon.id),lowest)+'</td>').join('')+'</tr>';
  }).join('');
  const cards=salons.map(salon=>{
   const mode=salon.provider_type==='independent'?({at_location:'No próprio local',home:'Ao domicílio',both:'No local e ao domicílio'}[salon.service_mode]||'Por marcação'):'Estabelecimento';
   const phone=window.mozCompareContext.salonWhatsAppNumber(salon),contact=phone?'<a href="https://wa.me/'+esc(phone)+'" target="_blank" rel="noopener noreferrer">WhatsApp</a>':'';
   return '<article class="moz-compare-card"><h3>'+esc(salon.name)+'</h3><p>'+esc(mode)+'</p><a href="'+esc(window.mozCompareContext.salonSeoPath(salon))+'">Ver perfil completo</a>'+contact+'<button type="button" class="btn" data-book-salon="'+esc(salon.id)+'">Pedir marcação</button><button type="button" data-remove-compare="'+esc(salon.id)+'">Remover</button></article>';
  }).join('');
  const table=rows.length?'<div class="moz-compare-table-wrap"><table class="moz-compare-table"><thead><tr><th scope="col">Serviço</th>'+headers+'</tr></thead><tbody>'+body+'</tbody></table></div>':'<p class="empty">Ainda não há serviços publicados nestes perfis.</p>';
  byId('mozCompareCards').innerHTML=table+'<p class="moz-compare-disclaimer">Os valores são os publicados pelos profissionais. A base de dados ainda não fornece a data de confirmação de cada preço. Quando há vários preços para o mesmo nome de serviço, mostramos o menor valor publicado. Confirma sempre o preço final e a disponibilidade antes de marcar.</p><div class="moz-compare-businesses">'+cards+'</div>';
  modal.classList.add('is-open');document.body.style.overflow='hidden';byId('mozCompareClose').focus();
 }
 function comparisonUrl(){
  const url=new URL(location.href);
  url.searchParams.set('comparar',[...selected].join(','));
  return url.href;
 }
 function share(){
  const salons=[...selected].map(id=>window.mozCompareContext.getSalons().find(salon=>String(salon.id)===id)).filter(Boolean);
  if(!salons.length)return;
  const url=comparisonUrl(),lines=['Comparação MOZ SALÕES'];
  salons.forEach(salon=>{
   lines.push('',salon.name,'Localização: '+[salon.neighborhood,salon.district,salon.province].filter(Boolean).join(', '));
   window.mozCompareContext.getServices().filter(service=>service.salon_id===salon.id).forEach(service=>lines.push(service.name+': '+(service.price_mzn!==null&&Number.isFinite(Number(service.price_mzn))?money(Number(service.price_mzn)):'Sob consulta')));
  });
  lines.push('Abre a comparação completa: '+url);
  const payload={title:'Comparação MOZ SALÕES',text:lines.join('\n'),url};
  if(navigator.share){navigator.share(payload).catch(error=>{if(error?.name!=='AbortError')alert('Não foi possível partilhar agora.');});}
  else if(navigator.clipboard?.writeText){navigator.clipboard.writeText(payload.text).then(()=>alert('Comparação e ligação copiadas.')).catch(()=>alert('Não foi possível copiar a comparação.'));}
  else{const area=document.createElement('textarea');area.value=payload.text;document.body.appendChild(area);area.select();document.execCommand('copy');area.remove();alert('Comparação e ligação copiadas.');}
 }
 function restoreFromUrl(){
  const ids=(new URLSearchParams(location.search).get('comparar')||'').split(',').map(id=>id.trim()).filter(Boolean).slice(0,3);
  if(!ids.length||!Array.isArray(window.mozCompareContext.getSalons())||!window.mozCompareContext.getSalons().length)return;
  selected.clear();
  ids.forEach(id=>{if(window.mozCompareContext.getSalons().some(salon=>String(salon.id)===id))selected.add(id);});
  update();
  if(selected.size){open();}
 }
 document.addEventListener('click',event=>{
  const add=event.target.closest('[data-compare-salon]');
  if(add){
   const id=String(add.dataset.compareSalon);lastTrigger=add;
   if(selected.has(id))selected.delete(id);
   else if(selected.size>=3){alert('Podes comparar até 3 salões de cada vez. Remove um para escolher outro.');return;}
   else selected.add(id);
   update();return;
  }
  const remove=event.target.closest('[data-remove-compare]');
  if(remove){selected.delete(String(remove.dataset.removeCompare));update();if(selected.size)open();else close();return;}
  const booking=event.target.closest('[data-book-salon]');
  if(booking&&modal.classList.contains('is-open')){
   const salonId=String(booking.dataset.bookSalon||'');
   close();
   // O fluxo de marcação existente está delegado ao directório (#results).
   // Reutiliza esse botão para preservar autenticação, validações e selecção do serviço.
   const original=[...document.querySelectorAll('#results [data-book-salon]')].find(button=>String(button.dataset.bookSalon)===salonId);
   if(original)original.click();
   else alert('Este salão já não está disponível no directório. Actualiza a página e tenta novamente.');
   return;
  }
  if(event.target.id==='mozCompareShare'){share();return;}
  if(event.target.id==='mozCompareOpen'){open();return;}
  if(event.target.id==='mozCompareClear'){selected.clear();update();close();return;}
  if(event.target.id==='mozCompareClose'||event.target===modal)close();
 });
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&modal.classList.contains('is-open'))close();});
 const resultsRoot=document.getElementById('results');
 if(resultsRoot)new MutationObserver(update).observe(resultsRoot,{childList:true,subtree:true});
 document.addEventListener('moz-directory-ready',restoreFromUrl);
 if(window.mozDirectoryReady)restoreFromUrl();
 update();
})();