(()=>{'use strict';
const $=id=>document.getElementById(id),keys={calendar:'moz-cresce-calendar-v1',challenge:'moz-cresce-challenge-v1'};
const clean=s=>String(s||'').trim(),num=id=>{const n=Number($(id).value);return Number.isFinite(n)&&n>=0?Math.floor(n):0;};
const localDate=value=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;const [y,m,d]=value.split('-').map(Number);const date=new Date(y,m-1,d);return date.getFullYear()===y&&date.getMonth()===m-1&&date.getDate()===d?date:null;};
const fmtDate=d=>d.toLocaleDateString('pt-MZ',{weekday:'short',day:'2-digit',month:'short'});
const safeStore=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}};
const readStore=key=>{try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}};
const copyText=async(text,status)=>{try{await navigator.clipboard.writeText(text);if(status)$(status).textContent='Texto copiado. Já podes colar onde pretendes divulgar.';}catch{if(status)$(status).textContent='Cópia automática indisponível. Selecciona o texto e copia manualmente.';}};
const focusLabels={new:['Apresentar o salão','Mostrar um serviço com preço e localização','Partilhar um trabalho recente','Convidar novos clientes a contactar'],return:['Agradecer a confiança','Relembrar um serviço já realizado','Enviar mensagem de seguimento autorizada','Partilhar uma novidade sem pressionar'],portfolio:['Mostrar um trabalho com autorização','Explicar o processo e o cuidado aplicado','Apresentar a especialidade do salão','Convidar a ver o portfólio e pedir informações'],slots:['Anunciar um horário realmente livre','Partilhar a disponibilidade nos estados','Actualizar o perfil e responder aos pedidos','Rever se o horário foi preenchido'],service:['Apresentar o serviço e o seu benefício real','Mostrar uma fotografia autorizada','Explicar preço, duração ou condições','Convidar a pedir informações']};
let calendarPlan=[];
$('buildCalendar')?.addEventListener('click',()=>{
 const start=localDate($('calendarStart').value);if(!start){$('calendarStatus').textContent='Escolhe uma data válida para começar.';return;}
 const focus=$('calendarFocus').value,perWeek=Number($('calendarDays').value),channel=$('calendarChannel').value,ideas=focusLabels[focus]||focusLabels.new;calendarPlan=[];
 for(let week=0;week<4;week++){for(let n=0;n<perWeek;n++){const day=new Date(start);day.setDate(day.getDate()+week*7+Math.round(n*6/Math.max(1,perWeek-1)));calendarPlan.push({date:day.getFullYear()+'-'+String(day.getMonth()+1).padStart(2,'0')+'-'+String(day.getDate()).padStart(2,'0'),week:week+1,title:ideas[(week+n)%ideas.length],channel,done:false});}}
 const root=$('calendarOutput');root.replaceChildren();calendarPlan.forEach((item,i)=>{const row=document.createElement('article');row.className='suite-row';const title=document.createElement('strong');title.textContent='Semana '+item.week+' · '+fmtDate(localDate(item.date))+' — '+item.title;const detail=document.createElement('small');detail.textContent='Canal: '+item.channel+' · Acção '+(i+1)+' de '+calendarPlan.length;row.append(title,detail);root.append(row);});
 $('calendarStatus').textContent=calendarPlan.length+' acções planeadas para 4 semanas. Ajusta as datas e confirma os detalhes antes de publicar.';
});
$('saveCalendar')?.addEventListener('click',()=>{if(!calendarPlan.length){$('calendarStatus').textContent='Cria primeiro o calendário.';return;}if(safeStore(keys.calendar,calendarPlan))$('calendarStatus').textContent='Calendário guardado neste dispositivo.';else $('calendarStatus').textContent='Não foi possível guardar. Verifica o espaço disponível no navegador.';});
$('makeSlotPost')?.addEventListener('click',()=>{
 const service=clean($('slotService').value),date=localDate($('slotDate').value),time=clean($('slotTime').value),place=clean($('slotPlace').value),price=clean($('slotPrice').value),contact=clean($('slotContact').value);
 if(!service||!date||!time){$('slotStatus').textContent='Indica o serviço, o dia e a hora disponíveis.';return;}
 if(price!==''&&(!Number.isFinite(Number(price))||Number(price)<0)){$('slotStatus').textContent='Confirma o preço.';return;}
 const text='📣 HORÁRIO DISPONÍVEL\nTemos uma vaga para '+service+' no dia '+fmtDate(date)+' às '+time+'.'+(place?'\n📍 '+place: '')+(price?'\n💰 Preço: '+Number(price).toLocaleString('pt-MZ')+' MT':'')+'\n\nQueres reservar? Contacta-nos'+(contact?' pelo '+contact:' por mensagem')+' para confirmar a disponibilidade.\n\nMOZ SALÕES · Informação sujeita a confirmação pelo salão.';
 $('slotText').value=text;$('slotOutput').hidden=false;$('slotStatus').textContent='Anúncio preparado. Confirma que a vaga continua livre antes de partilhar.';
});
$('copySlot')?.addEventListener('click',()=>copyText($('slotText').value,'slotStatus'));
$('shareSlot')?.addEventListener('click',async()=>{const text=$('slotText').value;try{if(navigator.share)await navigator.share({title:'Horário disponível',text});else await copyText(text,'slotStatus');}catch(e){if(e.name!=='AbortError')await copyText(text,'slotStatus');}});
$('makeReturnMessage')?.addEventListener('click',()=>{
 const name=clean($('returnName').value),service=clean($('returnService').value),when=$('returnWhen').value,salon=clean($('returnSalon').value)||'a nossa equipa';
 if(!service||!clean($('returnSalon').value)){$('returnStatus').textContent='Indica o último serviço e o nome do salão.';return;}
 $('returnText').value='Olá'+(name?' '+name:'')+'! Aqui é da '+salon+'. Esperamos que esteja tudo bem contigo. Já '+when+' desde o teu atendimento de '+service+' e gostaríamos de saber se correu tudo bem. Se precisares de informações ou quiseres marcar novamente, estamos disponíveis para ajudar, sem qualquer compromisso. Obrigado(a) pela confiança!';
 $('returnOutput').hidden=false;$('returnStatus').textContent='Mensagem pronta para rever. O contacto do cliente não é guardado.';
});
$('copyReturn')?.addEventListener('click',()=>copyText($('returnText').value,'returnStatus'));
$('openReturnWhatsApp')?.addEventListener('click',()=>{
 const raw=clean($('returnPhone').value),digits=raw.replace(/\D/g,''),phone=digits.length===9?'258'+digits:digits;
 if(raw&&(!/^\d{9,15}$/.test(phone))){$('returnStatus').textContent='Confirma o número, incluindo o indicativo do país quando necessário.';return;}
 const url='https://wa.me/'+phone+'?text='+encodeURIComponent($('returnText').value);
 window.open(url,'_blank','noopener,noreferrer');
 $('returnStatus').textContent='WhatsApp aberto com a mensagem preenchida. Revê e envia manualmente se estiver tudo correcto.';
});
$('makeStaffPost')?.addEventListener('click',()=>{
 const name=clean($('staffName').value),skill=clean($('staffSkill').value),salon=clean($('staffSalon').value),place=clean($('staffPlace').value),contact=clean($('staffContact').value);
 if(!name||!skill||!salon){$('staffStatus').textContent='Preenche o nome profissional, a especialidade e o salão.';return;}
 if(!$('staffConsent').checked){$('staffStatus').textContent='Confirma que tens autorização da pessoa para divulgar estes dados.';return;}
 $('staffText').value='✨ CONHECE A NOSSA EQUIPA!\n\n'+name+' faz parte da equipa da '+salon+', com especialidade em '+skill+'.'+(place?'\n📍 '+place:'')+'\n\nQueres conhecer o trabalho ou pedir informações sobre este serviço? '+(contact||'Entra em contacto directamente com o salão.')+'\n\n#MOZSALOES #ProfissionaisDeBeleza #BelezaMoçambique';
 $('staffOutput').hidden=false;$('staffStatus').textContent='Apresentação criada. Revê os dados e partilha com autorização da pessoa.';
});
$('copyStaff')?.addEventListener('click',()=>copyText($('staffText').value,'staffStatus'));
$('makePortfolioPost')?.addEventListener('click',()=>{
 const work=clean($('portfolioWork').value),salon=clean($('portfolioSalon').value),raw=clean($('portfolioUrl').value);
 if(!work||!salon){$('portfolioOutput').hidden=true;return;}
 let profile='';if(raw){try{const url=new URL(raw);if(url.protocol!=='https:'&&url.protocol!=='http:')throw new Error();profile='\nConhece o perfil: '+url.href;}catch{$('portfolioOutput').hidden=true;return;}}
 $('portfolioText').value='✨ Um trabalho que merece ser visto!\n\n'+salon+' apresenta '+work+', realizado pela nossa equipa. Cada detalhe é preparado com atenção.\n\nQueres saber mais sobre este serviço ou confirmar disponibilidade? Entra em contacto directamente com o salão.'+profile+'\n\n#MOZSALOES #BelezaMoçambique';
 $('portfolioOutput').hidden=false;
});
$('copyPortfolio')?.addEventListener('click',()=>copyText($('portfolioText').value,'portfolioStatus'));
const checkboxes=[...document.querySelectorAll('#challengeChecks input[type="checkbox"]')];
const weekKey=()=>{const d=new Date(),jan=new Date(d.getFullYear(),0,1),week=Math.ceil((((d-jan)/86400000)+jan.getDay()+1)/7);return d.getFullYear()+'-W'+String(week).padStart(2,'0');};
function updateChallenge(){const total=checkboxes.filter(x=>x.checked).length;const percent=Math.round(total/Math.max(1,checkboxes.length)*100);$('challengeProgress').style.width=percent+'%';$('challengeStatus').textContent=total+' de '+checkboxes.length+' acções concluídas esta semana.'+(total===checkboxes.length?' Excelente! Revê os resultados e define a próxima meta.':'');}
function loadChallenge(){const saved=readStore(keys.challenge),week=weekKey();checkboxes.forEach(x=>x.checked=Boolean(saved&&saved.week===week&&saved.items&&saved.items.includes(x.value)));updateChallenge();}
checkboxes.forEach(x=>x.addEventListener('change',()=>{safeStore(keys.challenge,{week:weekKey(),items:checkboxes.filter(y=>y.checked).map(y=>y.value)});updateChallenge();}));
$('resetChallenge')?.addEventListener('click',()=>{checkboxes.forEach(x=>x.checked=false);safeStore(keys.challenge,{week:weekKey(),items:[]});updateChallenge();});
$('runDiagnosis')?.addEventListener('click',()=>{
 const reach=num('diagReach'),leads=num('diagLeads'),bookings=num('diagBookings'),visits=num('diagVisits'),out=$('diagnosisResult');
 if(leads>reach&&reach>0||bookings>leads||visits>bookings){out.textContent='Os totais não parecem coerentes: contactos ≤ alcance, marcações ≤ contactos e visitas ≤ marcações. Corrige os números.';return;}
 let title,advice;
 if(reach===0){title='Ainda não há alcance registado.';advice='Começa por actualizar o perfil, divulgar um trabalho autorizado e partilhar uma campanha nos teus canais.';}
 else if(leads===0||leads/reach<.05){title='O primeiro desafio é transformar visualizações em contactos.';advice='Melhora as fotografias, mostra claramente serviços, preços e localização e termina cada publicação com uma forma simples de contactar.';}
 else if(bookings/leads<.4){title='Recebes contactos, mas poucas conversas chegam à marcação.';advice='Responde com clareza, informa preços e horários reais e facilita a escolha de um horário. Confirma sempre as marcações.';}
 else if(visits/bookings<.7){title='Há marcações que não se transformam em atendimentos.';advice='Reforça a confirmação, envia lembretes manuais e explica como reagendar. Não registes pedidos como visitas realizadas.';}
 else{title='O funil está a converter de forma consistente.';advice='Repete o canal e o tipo de conteúdo que funcionaram, pede avaliações sem pressão e trabalha a fidelização.';}
 out.replaceChildren();const strong=document.createElement('strong');strong.textContent=title;const p=document.createElement('p');p.textContent=advice;out.append(strong,p);
});
loadChallenge();
})();