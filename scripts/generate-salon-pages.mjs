import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SITE = 'https://moz-saloes.github.io/MOZ-SALOES/';
const OUTPUT = path.join(ROOT, 'saloes');
const PAGE_SIZE = 1000;

function readConfig() {
  // A configuração do cliente foi modularizada para app.js; manter index.html como fallback
  // permite que o gerador continue compatível com versões anteriores do site.
  const sources = ['app.js', 'index.html'];
  let source = '';
  for (const filename of sources) {
    const candidate = fs.readFileSync(path.join(ROOT, filename), 'utf8');
    if (/const SUPABASE_URL=/.test(candidate) &&
        /const SUPABASE_PUBLISHABLE_KEY=/.test(candidate)) {
      source = candidate;
      break;
    }
  }
  const url = source.match(/const SUPABASE_URL=['"]([^'"]+)['"]/);
  const key = source.match(/const SUPABASE_PUBLISHABLE_KEY=['"]([^'"]+)['"]/);
  if (!url || !key) throw new Error('Não foi possível identificar a configuração pública do Supabase em app.js ou index.html.');
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url[1])) throw new Error('URL Supabase inesperado.');
  if (!key[1].startsWith('sb_publishable_')) throw new Error('A chave configurada não é uma chave publishable.');
  return { url: url[1], key: key[1] };
}

async function fetchRows(config, table, select, filters = []) {
  const all = [];
  for (let offset = 0; offset < 100000; offset += PAGE_SIZE) {
    const url = new URL(config.url + '/rest/v1/' + table);
    url.searchParams.set('select', select);
    for (const [name, value] of filters) url.searchParams.set(name, value);
    const response = await fetch(url, {
      headers: {
        apikey: config.key,
        Authorization: 'Bearer ' + config.key,
        Range: offset + '-' + (offset + PAGE_SIZE - 1),
        'Range-Unit': 'items'
      },
      signal: AbortSignal.timeout(30000)
    });
    if (!response.ok) {
      const body = await response.text();
      throw new Error('Supabase ' + table + ' respondeu ' + response.status + ': ' + body.slice(0, 500));
    }
    const rows = await response.json();
    if (!Array.isArray(rows)) throw new Error('Resposta inesperada ao consultar ' + table + '.');
    all.push(...rows);
    if (rows.length < PAGE_SIZE) return all;
  }
  throw new Error('A consulta de ' + table + ' excedeu o limite de segurança de paginação.');
}

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
}
function cleanText(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}
function slugify(value) {
  return cleanText(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70) || 'salao';
}
function pagePath(salon) {
  return 'saloes/' + slugify(salon.name) + '-' + String(salon.id) + '/';
}
function publicImage(config, imagePath) {
  const value = String(imagePath ?? '').trim();
  if (!value) return '';
  if (/^https?:\/\//i.test(value)) return value;
  return config.url + '/storage/v1/object/public/salon-images/' +
    value.split('/').map(encodeURIComponent).join('/');
}
function whatsappNumber(value) {
  let digits = String(value ?? '').replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('258')) digits = digits.slice(3);
  if (digits.length === 10 && digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length === 9 && digits.startsWith('8')) digits = '258' + digits;
  return /^2588\d{8}$/.test(digits) ? digits : '';
}
function locationText(s) {
  return [s.neighborhood, s.city, s.municipality, s.district, s.province, 'Moçambique']
    .filter(Boolean).map(cleanText).filter((v, i, a) => a.indexOf(v) === i).join(', ');
}
function money(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n.toLocaleString('pt-MZ') + ' MT' : 'Preço sob consulta';
}
function jsonForHtml(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}
function brandHex(value, fallback) { return /^#[0-9a-f]{6}$/i.test(String(value ?? '')) ? String(value).toLowerCase() : fallback; }
function safeSocialLink(value, hosts) {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  try {
    const url = new URL(raw);
    const host = url.hostname.toLowerCase();
    if (url.protocol !== 'https:' || url.username || url.password ||
        !hosts.some(domain => host === domain || host.endsWith('.' + domain))) return '';
    return url.href;
  } catch { return ''; }
}

function parseTransformation(row) {
  const match = String(row.caption || '').match(/^\[\[MOZ_TRANSFORM_V1\|([^|]*)\|([^|]+)\|(\d+)\|([^|]*)\]\]$/);
  if (!match) return null;
  try { return { title: decodeURIComponent(match[1]), groupId: match[2], step: Number(match[3]), caption: decodeURIComponent(match[4]) }; }
  catch { return null; }
}

function renderPage(config, salon, services, images) {
  const title = cleanText(salon.name) + ' | Serviços, preços e contactos em ' +
    [salon.district, salon.province].filter(Boolean).join(', ');
  const description = cleanText(salon.description) ||
    (salon.provider_type === 'independent'
      ? 'Consulta os serviços e contactos deste profissional de beleza em Moçambique.'
      : 'Consulta os serviços, preços, fotografias e contactos deste salão em Moçambique.');
  const canonical = SITE + pagePath(salon);
  const photos = images.map(row => {
    const transformation = parseTransformation(row);
    return { url: publicImage(config, row.image_path), caption: transformation ? transformation.caption : cleanText(row.caption) || 'Fotografia de trabalhos de ' + salon.name, transformation };
  }).filter(row => row.url);
  const transformationGroups = new Map();
  for (const photo of photos) {
    if (!photo.transformation) continue;
    const key = photo.transformation.groupId;
    if (!transformationGroups.has(key)) transformationGroups.set(key, []);
    transformationGroups.get(key).push(photo);
  }
  const transformationGallery = [...transformationGroups.entries()].map(([, steps]) => {
    steps.sort((a,b) => a.transformation.step - b.transformation.step);
    const title = steps[0].transformation.title;
    if (steps.length < 2) return '';
    return '<article class="transformation-case"><h3>' + esc(title) + '</h3><ol class="transformation-steps">' +
      steps.map((photo,index) => '<li><span class="transformation-step-number">Etapa ' + (index+1) + '</span><figure><img src="' + esc(photo.url) + '" alt="' + esc(title + ' — ' + photo.caption) + '" loading="lazy" tabindex="0" role="button" aria-label="Ampliar fotografia"><figcaption>' + esc(photo.caption) + '</figcaption></figure></li>').join('') +
      '</ol><p class="transformation-disclosure">Sequência publicada pelo salão. As imagens e descrições são fornecidas pelo responsável pelo perfil; confirma os detalhes directamente antes de contratar.</p></article>';
  }).filter(Boolean).join('');
  const transformationSection = transformationGallery ? '<section class="transformations" aria-labelledby="transformationsTitle"><span class="eyebrow">PROCESSO E RESULTADO</span><h2 id="transformationsTitle">MOZ TRANSFORMAÇÕES</h2><p class="muted">Vê como o trabalho evoluiu, etapa por etapa.</p>' + transformationGallery + '</section>' : '';
  const brandPrimary = brandHex(salon.brand_primary, '#1558a6');
  const brandSecondary = brandHex(salon.brand_secondary, '#102b63');
  const brandAccent = brandHex(salon.brand_accent, '#e8b75a');
  const brandSurface = brandHex(salon.brand_surface, '#ffffff');
  const brandStyle = ['classic', 'minimal', 'bold'].includes(salon.brand_style) ? salon.brand_style : 'classic';
  const brandLayout = ['standard', 'compact', 'editorial'].includes(salon.brand_layout) ? salon.brand_layout : 'standard';
  const phone = whatsappNumber(salon.whatsapp) || whatsappNumber(salon.phone);
  const place = locationText(salon);
  const serviceRows = services.map(service =>
    '<li><span>' + esc(service.name) + '</span><strong>' +
    esc(service.price_mzn === null ? 'Preço sob consulta' : money(service.price_mzn)) + '</strong></li>'
  ).join('');
  const ordinaryPhotos = photos.filter(photo => !photo.transformation);
  const gallery = ordinaryPhotos.length
    ? '<section class="gallery" aria-label="Fotografias"><h2>Fotografias e portefólio</h2><div class="photos">' +
      ordinaryPhotos.map(photo => '<figure><img src="' + esc(photo.url) + '" alt="' + esc(photo.caption) +
        '" loading="lazy" tabindex="0" role="button" aria-label="Ampliar fotografia"><figcaption>' + esc(photo.caption) + '</figcaption></figure>').join('') +
      '</div></section>'
    : '';
  const galleryViewer = '<dialog class="salon-photo-viewer" id="salonPhotoViewer" aria-label="Galeria de fotografias do salão"><header><strong id="salonPhotoCount">Fotografia 1 de 1</strong><button type="button" id="salonPhotoClose" aria-label="Fechar galeria">Fechar ✕</button></header><img id="salonPhotoImage" alt=""><footer><button type="button" id="salonPhotoPrev">← Anterior</button><span id="salonPhotoCaption"></span><button type="button" id="salonPhotoNext">Seguinte →</button></footer></dialog>';
  const galleryViewerScript = '<script>(()=>{const dialog=document.getElementById("salonPhotoViewer"),image=document.getElementById("salonPhotoImage"),caption=document.getElementById("salonPhotoCaption"),count=document.getElementById("salonPhotoCount"),prev=document.getElementById("salonPhotoPrev"),next=document.getElementById("salonPhotoNext");let photos=[],index=0,returnFocus=null;try{const preferences=JSON.parse(localStorage.getItem("moz-saloes-site-preferences-v1")||"null");if(preferences&&preferences.motion===false)document.documentElement.dataset.mozMotion="off";}catch{}const refresh=()=>{const photo=photos[index];if(!photo)return;image.src=photo.src;image.alt=photo.alt||"Fotografia do salão";caption.textContent=photo.alt||"Fotografia do salão";count.textContent="Fotografia "+(index+1)+" de "+photos.length;prev.disabled=index===0;next.disabled=index===photos.length-1;};const open=target=>{photos=[...document.querySelectorAll(".cover img,.photos img,.transformation-steps img")].filter((photo,index,all)=>all.findIndex(item=>item.src===photo.src)===index);index=photos.indexOf(target);if(index<0)return;returnFocus=target;refresh();dialog.showModal();};const close=()=>{dialog.close();image.removeAttribute("src");returnFocus?.focus?.();};prev.addEventListener("click",()=>{index=Math.max(0,index-1);refresh();});next.addEventListener("click",()=>{index=Math.min(photos.length-1,index+1);refresh();});document.getElementById("salonPhotoClose").addEventListener("click",close);document.addEventListener("click",event=>{const target=event.target.closest(".cover img,.photos img,.transformation-steps img");if(target)open(target);});document.addEventListener("keydown",event=>{if(event.target.matches(".cover img,.photos img,.transformation-steps img")&&(event.key==="Enter"||event.key===" ")){event.preventDefault();open(event.target);}if(!dialog.open)return;if(event.key==="ArrowLeft"){index=Math.max(0,index-1);refresh();}if(event.key==="ArrowRight"){index=Math.min(photos.length-1,index+1);refresh();}if(event.key==="Tab"){const controls=[document.getElementById("salonPhotoClose"),prev,next].filter(el=>!el.disabled);if(event.shiftKey&&document.activeElement===controls[0]){event.preventDefault();controls[controls.length-1].focus();}else if(!event.shiftKey&&document.activeElement===controls[controls.length-1]){event.preventDefault();controls[0].focus();}}});dialog.addEventListener("click",event=>{if(event.target===dialog)close();});dialog.addEventListener("cancel",event=>{event.preventDefault();close();});let touchStartX=0;image.addEventListener("touchstart",event=>{touchStartX=event.changedTouches[0].clientX;},{passive:true});image.addEventListener("touchend",event=>{const delta=event.changedTouches[0].clientX-touchStartX;if(Math.abs(delta)>45){index=Math.max(0,Math.min(photos.length-1,index+(delta<0?1:-1)));refresh();}},{passive:true});})();</'+'script>';
  const cover = photos[0]
    ? '<div class="cover"><img src="' + esc(photos[0].url) + '" alt="' + esc(photos[0].caption) + '" tabindex="0" role="button" aria-label="Ampliar fotografia de capa"></div>'
    : '<div class="cover cover-empty"><span>MOZ SALÕES</span><strong>O teu próximo serviço de beleza começa aqui.</strong></div>';
  const specialtyChips = (Array.isArray(salon.specialties) ? salon.specialties : [])
    .filter(Boolean).slice(0, 8).map(value => '<span class="chip">' + esc(value) + '</span>').join('');
  const languageChips = (Array.isArray(salon.languages) ? salon.languages : [])
    .filter(Boolean).slice(0, 5).map(value => '<span class="chip">Fala: ' + esc(value) + '</span>').join('');
  const callLink = salon.phone
    ? '<a class="secondary" href="tel:+' + esc(String(salon.phone).replace(/[^0-9]/g, '')) + '">Ligar</a>' : '';
  const shareButton = '<button class="secondary" type="button" id="shareProfile">Partilhar perfil</button>';

  const serviceMode = salon.provider_type === 'independent'
    ? ({ at_location: 'Atendimento no próprio local', home: 'Atendimento ao domicílio', both: 'Atendimento no local e ao domicílio' }[salon.service_mode] || 'Atendimento por marcação')
    : 'Estabelecimento de beleza';
  const serviceArea = salon.provider_type === 'independent'
    ? [salon.service_address, salon.service_areas].filter(Boolean).join(' · ')
    : [salon.address, salon.neighborhood, salon.district, salon.province].filter(Boolean).join(', ');
  const mapQuery = [salon.service_address || salon.address, salon.neighborhood, salon.city, salon.district, salon.province, 'Moçambique'].filter(Boolean).join(', ');
  const hasCoordinates = !(salon.provider_type === 'independent' && salon.service_mode === 'home') && salon.latitude !== null && salon.latitude !== undefined &&
    salon.longitude !== null && salon.longitude !== undefined &&
    Number.isFinite(Number(salon.latitude)) && Number.isFinite(Number(salon.longitude)) &&
    Number(salon.latitude) >= -90 && Number(salon.latitude) <= 90 &&
    Number(salon.longitude) >= -180 && Number(salon.longitude) <= 180;
  const exactLat = hasCoordinates ? Number(salon.latitude) : null;
  const exactLon = hasCoordinates ? Number(salon.longitude) : null;
  const mapLink = hasCoordinates
    ? '<a class="secondary" href="https://www.openstreetmap.org/?mlat=' + exactLat + '&mlon=' + exactLon + '#map=17/' + exactLat + '/' + exactLon + '" target="_blank" rel="noopener noreferrer">Ver ponto exacto no mapa</a>'
    : (mapQuery ? '<a class="secondary" href="https://www.openstreetmap.org/search?query=' + encodeURIComponent(mapQuery) + '" target="_blank" rel="noopener noreferrer">Pesquisar localização no mapa</a>' : '');
  const mapSection = hasCoordinates
    ? '<section class="profile-section map-section" aria-labelledby="mapTitle"><h2 id="mapTitle">Onde nos encontrar</h2><p class="muted">Ponto indicado pelo responsável deste perfil. Confirma a morada antes de te deslocares.</p><iframe title="Mapa da localização de ' + esc(salon.name) + '" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.openstreetmap.org/export/embed.html?bbox=' + (exactLon - 0.012) + '%2C' + (exactLat - 0.009) + '%2C' + (exactLon + 0.012) + '%2C' + (exactLat + 0.009) + '&layer=mapnik&marker=' + exactLat + '%2C' + exactLon + '"></iframe><p><a href="https://www.openstreetmap.org/?mlat=' + exactLat + '&mlon=' + exactLon + '#map=17/' + exactLat + '/' + exactLon + '" target="_blank" rel="noopener noreferrer">Abrir mapa completo ↗</a></p></section>'
    : '';
  const whatsappLink = phone
    ? '<a class="primary" href="https://wa.me/' + phone + '" target="_blank" rel="noopener noreferrer">Contactar pelo WhatsApp</a>' : '';
  const conversationTopics = [
    ['Serviços e preços', 'Gostaria de conhecer os serviços disponíveis e os respectivos preços.'],
    ['Vagas e horários', 'Têm disponibilidade para um atendimento? Que horários estão livres?'],
    ['Conhecer o espaço', 'Gostaria de conhecer melhor o vosso espaço, ambiente e localização.'],
    ['Marcar atendimento', 'Gostaria de marcar um atendimento. Podem ajudar-me?']
  ];
  const socialProfiles = [
    ['Facebook', salon.facebook_url, ['facebook.com', 'fb.com']],
    ['Instagram', salon.instagram_url, ['instagram.com']],
    ['TikTok', salon.tiktok_url, ['tiktok.com']],
    ['YouTube', salon.youtube_url, ['youtube.com', 'youtu.be']]
  ].map(([label, value, hosts]) => ({ label, url: safeSocialLink(value, hosts) })).filter(item => item.url);
  const socialSection = socialProfiles.length
    ? '<section class="social-links" aria-label="Redes sociais oficiais"><h2>Redes sociais</h2><div>' +
      socialProfiles.map(item => '<a href="' + esc(item.url) + '" target="_blank" rel="noopener noreferrer nofollow">' + esc(item.label) + ' ↗</a>').join('') +
      '</div></section>'
    : '';
  const conversationCard = phone
    ? '<section class="conversation-card" aria-labelledby="conversationTitle"><span class="eyebrow">ATENDIMENTO DIRECTO</span><h2 id="conversationTitle">Vamos conversar?</h2><p>Escolhe o que gostarias de saber. A mensagem abre no WhatsApp para a enviares quando estiveres pronto.</p><div class="conversation-prompts">' +
      conversationTopics.map(([label, question]) => '<a class="conversation-prompt" href="https://wa.me/' + phone + '?text=' + encodeURIComponent('Olá! Encontrei o perfil de ' + cleanText(salon.name) + ' no MOZ SALÕES. ' + question) + '" target="_blank" rel="noopener noreferrer">' + esc(label) + ' <span aria-hidden="true">↗</span></a>').join('') +
      '</div></section>'
    : '';
  const appLink = SITE + '?salao=' + encodeURIComponent(salon.id);
  const schema = {
    '@context': 'https://schema.org',
    '@type': salon.provider_type === 'independent' ? 'ProfessionalService' : 'BeautySalon',
    name: cleanText(salon.name),
    url: canonical,
    description,
    image: photos.map(p => p.url),
    telephone: salon.phone || undefined,
    sameAs: socialProfiles.map(item => item.url),
    address: {
      '@type': 'PostalAddress',
      streetAddress: salon.address || salon.service_address || undefined,
      addressLocality: [salon.neighborhood, salon.city, salon.district].filter(Boolean).join(', ') || undefined,
      addressRegion: salon.province || undefined,
      addressCountry: 'MZ'
    },
    areaServed: salon.service_areas || 'Moçambique',
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Serviços de ' + cleanText(salon.name),
      itemListElement: services.map(service => ({
        '@type': 'Offer',
        itemOffered: { '@type': 'Service', name: cleanText(service.name) },
        price: service.price_mzn === null ? undefined : Number(service.price_mzn),
        priceCurrency: 'MZN'
      }))
    }
  };
  // Reuse the same privacy- and range-checked decision as the visible map.
  // Home-only independent professionals must not leak exact coordinates in JSON-LD.
  if (hasCoordinates) {
    schema.geo = { '@type': 'GeoCoordinates', latitude: exactLat, longitude: exactLon };
  }
  for (const key of Object.keys(schema)) if (schema[key] === undefined) delete schema[key];

  return '<!doctype html>\n<html lang="pt-MZ">\n<head>\n' +
    '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n' +
    '<title>' + esc(title) + '</title>\n' +
    '<meta name="description" content="' + esc(description.slice(0, 300)) + '">\n' +
    '<meta name="robots" content="index,follow,max-image-preview:large">\n' +
    '<link rel="canonical" href="' + esc(canonical) + '">\n' +
    '<meta property="og:type" content="website"><meta property="og:locale" content="pt_MZ">\n' +
    '<meta property="og:site_name" content="MOZ SALÕES"><meta property="og:title" content="' + esc(title) + '">\n' +
    '<meta property="og:description" content="' + esc(description.slice(0, 300)) + '"><meta property="og:url" content="' + esc(canonical) + '">\n' +
    (photos[0] ? '<meta property="og:image" content="' + esc(photos[0].url) + '">\n' : '') +
    '<meta name="twitter:card" content="' + (photos[0] ? 'summary_large_image' : 'summary') + '">\n' +
    '<link rel="icon" type="image/svg+xml" href="../../favicon.svg">\n' +
    '<script type="application/ld+json">' + jsonForHtml(schema) + '</' + 'script>\n' +
    '<style>*{box-sizing:border-box}:root{--brand-primary:' + brandPrimary + ';--brand-secondary:' + brandSecondary + ';--brand-accent:' + brandAccent + ';--brand-surface:' + brandSurface + '}body{margin:0;background:#f3f6fb;color:#18243a;font:16px/1.65 system-ui,-apple-system,Segoe UI,sans-serif}header{background:var(--brand-secondary);color:white;padding:16px max(20px,calc((100% - 1040px)/2));display:flex;align-items:center;justify-content:space-between;gap:12px}header a{color:white;text-decoration:none;font-weight:800}.brand{font-weight:900;letter-spacing:.04em}main{max-width:1040px;margin:26px auto;padding:0 18px}.panel{background:var(--brand-surface);border:1px solid #e2e8f0;border-radius:20px;padding:clamp(18px,4vw,38px);box-shadow:0 12px 35px #102b630d}.cover{margin:-8px -8px 25px;border-radius:15px;overflow:hidden;background:#e9eff7}.cover img{display:block;width:100%;height:clamp(210px,38vw,390px);object-fit:cover}.cover img{cursor:zoom-in;transition:filter .22s ease}.cover img:hover,.cover img:focus-visible{filter:saturate(1.08)}.photos img{cursor:zoom-in;transition:transform .22s ease,filter .22s ease}.photos figure:hover img,.photos img:focus-visible{transform:scale(1.025);filter:saturate(1.08)}.salon-photo-viewer{width:min(96vw,1050px);max-width:96vw;max-height:94vh;border:1px solid #ffffff30;border-radius:18px;background:#081426;color:#fff;padding:12px;box-shadow:0 24px 90px #0008}.salon-photo-viewer::backdrop{background:#061226dd;backdrop-filter:blur(5px)}.salon-photo-viewer img{display:block;max-width:100%;max-height:75vh;margin:auto;object-fit:contain;animation:salonPhotoFade .2s ease}.salon-photo-viewer header{padding:4px 0 12px;background:transparent;display:flex;align-items:center;justify-content:space-between}.salon-photo-viewer footer{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 0 2px;color:#fff}.salon-photo-viewer button{border:1px solid #ffffff50;border-radius:9px;padding:9px 13px;background:#ffffff16;color:#fff;font:inherit;cursor:pointer}.salon-photo-viewer button:disabled{opacity:.35;cursor:not-allowed}html[data-moz-motion="off"] .salon-photo-viewer img,html[data-moz-motion="off"] .cover img,html[data-moz-motion="off"] .photos img{animation:none;transition:none}@keyframes salonPhotoFade{from{opacity:.35;transform:scale(.985)}to{opacity:1;transform:scale(1)}}@media(prefers-reduced-motion:reduce){.salon-photo-viewer img,.cover img,.photos img{animation:none;transition:none}}.cover-empty{min-height:190px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding:24px;background:linear-gradient(130deg,var(--brand-secondary),var(--brand-primary));color:#fff}.cover-empty span{font-weight:900;letter-spacing:.15em;color:#c4ddff}.cover-empty strong{font-size:clamp(1.2rem,3vw,2rem);max-width:550px;margin-top:12px}.eyebrow{color:var(--brand-primary);font-weight:800;text-transform:uppercase;font-size:.78rem;letter-spacing:.08em}h1{font-size:clamp(2rem,5vw,3.2rem);line-height:1.1;margin:.35em 0}.intro{max-width:780px;font-size:1.04rem;color:#34445e}.place,.muted{color:#5b687d}.chips{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0}.chip{background:#eef4fc;border-radius:999px;padding:6px 12px;font-size:.86rem;color:#24476f}.actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:22px}.social-links{margin-top:20px;padding:15px 0;border-top:1px solid #e7edf5;border-bottom:1px solid #e7edf5}.social-links h2{font-size:1.05rem;color:#102b63;margin:0 0 10px}.social-links>div{display:flex;flex-wrap:wrap;gap:9px}.social-links a{display:inline-flex;align-items:center;min-height:38px;padding:8px 12px;border:1px solid color-mix(in srgb,var(--brand-accent) 45%,#cbdcf0);border-radius:999px;background:#f5f9ff;color:#16477d;font-weight:750;text-decoration:none}.social-links a:focus-visible{outline:3px solid #1761b1;outline-offset:2px}.primary,.secondary{display:inline-flex;align-items:center;justify-content:center;padding:11px 16px;border-radius:10px;text-decoration:none;font-weight:750;cursor:pointer;font:inherit}.primary{background:var(--brand-primary);color:#fff;border:1px solid var(--brand-primary)}.secondary{border:1px solid #cbd5e1;color:#17345f;background:#fff}.conversation-card{margin-top:28px;padding:20px;border:1px solid color-mix(in srgb,var(--brand-primary) 24%,#cbdcf0);border-radius:16px;background:linear-gradient(120deg,color-mix(in srgb,var(--brand-primary) 8%,white),#fff)}.conversation-card h2{margin:5px 0;color:#102b63;font-size:1.35rem}.conversation-card>p{margin:5px 0 14px;color:#52647b}.conversation-prompts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.conversation-prompt{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:11px 13px;border:1px solid #d5e1ef;border-radius:11px;background:#fff;color:#17345f;text-decoration:none;font-weight:750;font-size:.9rem}.conversation-prompt span{color:var(--brand-primary)}.conversation-prompt:hover{border-color:#1761b1;background:#f8fbff}.profile-columns{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(240px,.85fr);gap:24px;margin-top:30px}.profile-section{min-width:0}.profile-section h2{font-size:1.25rem;margin:0 0 12px;color:#102b63}.services{list-style:none;padding:0;margin:0;border-top:1px solid #e7edf5}.services li{display:flex;justify-content:space-between;gap:18px;padding:13px 2px;border-bottom:1px solid #e7edf5}.services strong{white-space:nowrap}.contact-card{background:#f5f8fc;border:1px solid #e5ebf3;border-radius:14px;padding:17px}.contact-card p{margin:4px 0;color:#52647b;overflow-wrap:anywhere}.gallery{margin-top:30px}.gallery h2{font-size:1.25rem;color:#102b63}.photos{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:14px}.photos figure{margin:0;background:#f8fafc;border-radius:12px;overflow:hidden;border:1px solid #e5ebf3}.photos img{display:block;width:100%;height:230px;object-fit:cover}.photos figcaption{padding:9px 11px;color:#5b687d;font-size:.9rem}.transformations{margin-top:34px;padding-top:24px;border-top:1px solid #e5ebf3}.transformations>h2{margin:5px 0;color:#102b63}.transformation-case{margin-top:20px;padding:18px;border:1px solid #dbe5f0;border-radius:16px;background:#fbfdff}.transformation-case h3{margin:0 0 14px;color:#17345f}.transformation-steps{list-style:none;display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px;padding:0;margin:0}.transformation-steps li{min-width:0}.transformation-step-number{display:inline-block;margin-bottom:7px;padding:4px 9px;border-radius:999px;background:#eaf2fc;color:#1759a6;font-size:.78rem;font-weight:800}.transformation-steps figure{margin:0;height:100%;border:1px solid #e5ebf3;border-radius:12px;overflow:hidden;background:#fff}.transformation-steps img{display:block;width:100%;height:220px;object-fit:cover}.transformation-steps figcaption{padding:10px;color:#465872;font-size:.9rem}.transformation-disclosure{margin:13px 0 0;color:#68778c;font-size:.8rem}.profile-note{margin-top:24px;padding:13px 15px;border-left:3px solid #4e85bd;background:#f5f8fc;color:#586981;font-size:.85rem}footer{text-align:center;color:#66758c;padding:28px 18px;font-size:.9rem}a:focus-visible,button:focus-visible{outline:3px solid #eab308;outline-offset:3px}.panel.salon-brand-minimal{box-shadow:none;border-radius:10px}.panel.salon-brand-bold{border-width:2px;border-color:var(--brand-primary);box-shadow:0 14px 38px color-mix(in srgb,var(--brand-primary) 18%,transparent)}.panel.salon-layout-compact{padding:clamp(13px,3vw,24px)}.panel.salon-layout-editorial .cover img{height:clamp(260px,48vw,470px)}.panel .chip{background:color-mix(in srgb,var(--brand-primary) 10%,white);color:var(--brand-secondary)}@media(max-width:680px){header{align-items:flex-start;flex-direction:column}.conversation-prompts{grid-template-columns:1fr}.profile-columns{grid-template-columns:1fr}.services li{align-items:flex-start;flex-direction:column;gap:2px}.photos img{height:210px}.actions>*{flex:1 1 100%}}</style>\n' +
    '</head>\n<body>\n<header><a class="brand" href="' + SITE + '">MOZ SALÕES 🇲🇿</a><a href="' + SITE + '">Explorar directório</a></header>\n<main><article class="panel salon-brand-' + brandStyle + ' salon-layout-' + brandLayout + '">' + cover + '<div class="eyebrow">' + esc(salon.provider_type === 'independent' ? 'Profissional independente' : 'Salão de beleza') + '</div>\n<h1>' + esc(salon.name) + '</h1><p class="place">📍 ' + esc(place) + '</p>\n<p class="intro">' + esc(description) + '</p><div class="chips"><span class="chip">' + esc(serviceMode) + '</span>' +
    (salon.experience_years !== null && salon.experience_years !== undefined ? '<span class="chip">' + esc(salon.experience_years) + ' anos de experiência</span>' : '') + specialtyChips + languageChips +
    '</div>' + (serviceArea ? '<p class="muted">' + esc(serviceArea) + '</p>' : '') +
    '<div class="actions">' + whatsappLink + callLink + mapLink + '<a class="secondary" href="' + esc(appLink) + '">Ver perfil no directório</a>' + shareButton + '</div>' +
    socialSection + conversationCard + transformationSection + '<div class="profile-columns"><section class="profile-section"><h2>Serviços e preços</h2>' +
    (serviceRows ? '<ul class="services">' + serviceRows + '</ul>' : '<p class="muted">Este perfil ainda não tem serviços publicados. Contacta o profissional para mais informações.</p>') +
    '</section><aside class="profile-section contact-card"><h2>Contactar e visitar</h2><p><strong>' + esc(salon.name) + '</strong></p><p>' + esc(place) + '</p>' + (phone ? '<p>WhatsApp: +' + esc(phone) + '</p>' : '') + '<div class="actions">' + whatsappLink + callLink + mapLink + '</div><p class="muted">Confirma disponibilidade, preços e condições directamente com o profissional.</p></aside></div>' +
    gallery + galleryViewer + '<p class="profile-note">Este perfil apresenta informações fornecidas pelo salão ou profissional. Confirma os detalhes e a disponibilidade antes de marcar.</p></article></main>\n<footer>Perfil público no MOZ SALÕES · Directório digital de beleza de Moçambique</footer>\n' + galleryViewerScript + '\n<script>document.getElementById("shareProfile")?.addEventListener("click",async()=>{const data={title:document.title,text:"Consulta este perfil no MOZ SALÕES:",url:location.href};try{if(navigator.share)await navigator.share(data);else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(location.href);alert("Link do perfil copiado.");}else{const field=document.createElement("textarea");field.value=location.href;document.body.appendChild(field);field.select();document.execCommand("copy");field.remove();alert("Link do perfil copiado.");}}catch(error){if(error?.name!=="AbortError")alert("Não foi possível partilhar agora. Copia o endereço desta página.");}});</script>\n</body>\n</html>\n';
}

function renderSitemap(urls, lastmod) {
  const entries = [
    '<url><loc>' + SITE + '</loc><lastmod>' + lastmod + '</lastmod><changefreq>daily</changefreq><priority>1.0</priority></url>',
    '<url><loc>' + SITE + 'inspiracoes.html</loc><lastmod>' + lastmod + '</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>',
    '<url><loc>' + SITE + 'saloes-parceiros.html</loc><lastmod>' + lastmod + '</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>',
    '<url><loc>' + SITE + 'gestao-salao.html</loc><lastmod>' + lastmod + '</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>',
    '<url><loc>' + SITE + 'fidelizacao.html</loc><lastmod>' + lastmod + '</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>',
    '<url><loc>' + SITE + 'academia.html</loc><lastmod>' + lastmod + '</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>',
    '<url><loc>' + SITE + 'cartao-profissional.html</loc><lastmod>' + lastmod + '</lastmod><changefreq>monthly</changefreq><priority>0.6</priority></url>',
    ...urls.map(url => '<url><loc>' + esc(url) + '</loc><lastmod>' + lastmod + '</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>')
  ];
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    entries.map(entry => '  ' + entry).join('\n') + '\n</urlset>\n';
}

async function fetchSalonRows(config) {
  const legacy = 'id,name,description,phone,whatsapp,province,district,municipality,city,neighborhood,address,latitude,longitude,status,provider_type,service_mode,service_address,service_areas,experience_years,specialties,languages';
  const withSocial = legacy + ',facebook_url,instagram_url,tiktok_url,youtube_url';
  const withBrand = withSocial + ',brand_primary,brand_secondary,brand_accent,brand_surface,brand_style,brand_layout';
  try {
    return await fetchRows(config, 'salons', withBrand, [['status', 'eq.active'], ['order', 'name.asc']]);
  } catch (error) {
    if (/brand_primary|brand_secondary|brand_accent|brand_surface|brand_style|brand_layout|schema cache|column/i.test(error.message)) {
      console.warn('Campos de identidade visual ainda não existem no projecto Supabase; as páginas serão geradas com o estilo original.');
      try { return await fetchRows(config, 'salons', withSocial, [['status', 'eq.active'], ['order', 'name.asc']]); }
      catch (socialError) {
        if (!/facebook_url|instagram_url|tiktok_url|youtube_url|schema cache|column/i.test(socialError.message)) throw socialError;
        return fetchRows(config, 'salons', legacy, [['status', 'eq.active'], ['order', 'name.asc']]);
      }
    }
    if (!/facebook_url|instagram_url|tiktok_url|youtube_url|schema cache|column/i.test(error.message)) throw error;
    console.warn('Campos de redes sociais ainda não existem no projecto Supabase; serão omitidos nas páginas geradas.');
    return fetchRows(config, 'salons', legacy, [['status', 'eq.active'], ['order', 'name.asc']]);
  }
}

async function main() {
  const config = readConfig();
  const [salons, services, images] = await Promise.all([
    fetchSalonRows(config),
    fetchRows(config, 'services', 'id,salon_id,name,price_mzn,active', [['active', 'eq.true'], ['order', 'name.asc']]),
    fetchRows(config, 'salon_images', 'salon_id,image_path,caption,sort_order', [['order', 'sort_order.asc']])
  ]);
  if (!salons.length) console.log('Nenhum perfil activo foi encontrado; será publicado apenas o directório.');
  fs.rmSync(OUTPUT, { recursive: true, force: true });
  fs.mkdirSync(OUTPUT, { recursive: true });
  const serviceMap = new Map();
  for (const row of services) {
    if (!serviceMap.has(row.salon_id)) serviceMap.set(row.salon_id, []);
    serviceMap.get(row.salon_id).push(row);
  }
  const imageMap = new Map();
  for (const row of images) {
    if (!imageMap.has(row.salon_id)) imageMap.set(row.salon_id, []);
    imageMap.get(row.salon_id).push(row);
  }
  const urls = [];
  for (const salon of salons) {
    if (!salon.id || !salon.name) continue;
    const relative = pagePath(salon);
    const directory = path.join(ROOT, relative);
    fs.mkdirSync(directory, { recursive: true });
    const html = renderPage(config, salon, serviceMap.get(salon.id) || [], imageMap.get(salon.id) || []);
    fs.writeFileSync(path.join(directory, 'index.html'), html, 'utf8');
    urls.push(SITE + relative);
  }
  const date = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), renderSitemap(urls, date), 'utf8');
  fs.writeFileSync(path.join(OUTPUT, 'index.html'),
    '<!doctype html><html lang="pt-MZ"><head><meta charset="utf-8"><meta name="robots" content="noindex,follow"><meta http-equiv="refresh" content="0;url=../"></head><body><p><a href="../">Voltar ao MOZ SALÕES</a></p></body></html>\n', 'utf8');
  console.log('Páginas públicas geradas: ' + urls.length);
  console.log('Sitemap actualizado com ' + (urls.length + 1) + ' URLs.');
}

main().catch(error => {
  const message = String(error?.message || error || 'Erro desconhecido');
  if (/\\b402\\b|exceed_cached_egress_quota|all services restricted/i.test(message)) {
    console.error('Geração SEO interrompida: a API pública do Supabase está temporariamente restringida por quota (HTTP 402). Nenhuma página SEO nem sitemap foi substituído; o workflow termina sem publicar dados vazios ou desactualizados.');
  } else {
    console.error(message);
  }
  process.exitCode = 1;
});
