(() => {
'use strict';
const SUPABASE_URL = 'https://wxwbxvvjsgmsrukdfmzq.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_W7Kyr0OpmOnGqApgnK8Oyg_uyT7RiXB';
const publicClient = window.supabase?.createClient?.(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
});
const authClient = window.supabaseClient;
if (!publicClient || !authClient) return;
const REVIEW_CACHE_KEY = 'moz-saloes:public-reviews:v1';
const REVIEW_CACHE_TTL = 5 * 60 * 1000;

const style = document.createElement('style');
style.textContent = [
'.salon-review-widget{margin:12px 0 4px;padding:12px;border:1px solid rgba(80,145,210,.28);border-radius:12px;background:rgba(35,105,175,.07);color:inherit}',
'.salon-review-summary{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}',
'.salon-review-score{font-weight:850;color:inherit}.salon-review-stars{color:#e5a526;letter-spacing:1px;white-space:nowrap}.salon-review-count{font-size:.78rem;opacity:.78}',
'.salon-review-open{border:1px solid #377fc1;border-radius:9px;padding:8px 11px;background:#145ca8;color:#fff;font:inherit;font-size:.8rem;font-weight:800;cursor:pointer}.salon-review-open:hover{filter:brightness(1.1)}',
'.salon-review-comments{display:grid;gap:5px;margin-top:8px}.salon-review-comment{margin:0;font-size:.8rem;line-height:1.4;opacity:.86;overflow-wrap:anywhere}.salon-review-note{display:block;margin-top:7px;font-size:.72rem;opacity:.72}',
'.salon-review-dialog{width:min(520px,calc(100% - 28px));max-width:520px;border:1px solid #31577f;border-radius:18px;padding:22px;background:#0a1930;color:#edf5ff;box-shadow:0 24px 70px #0009}',
'.salon-review-dialog::backdrop{background:#020b18c9}.salon-review-dialog h2{margin:0 0 7px;color:#fff;font-size:1.25rem}.salon-review-dialog p{color:#c5d8ed;line-height:1.5}',
'.salon-review-dialog label{display:block;margin:13px 0 6px;font-weight:750;color:#e4efff}.salon-review-dialog select,.salon-review-dialog textarea{display:block;width:100%;box-sizing:border-box;padding:11px;border:1px solid #527294;border-radius:10px;background:#102744;color:#fff;font:inherit}.salon-review-dialog textarea{resize:vertical;min-height:105px}',
'.salon-review-dialog button{min-height:42px;border:1px solid #4b83ba;border-radius:10px;padding:9px 13px;background:#1763a8;color:#fff;font:inherit;font-weight:800;cursor:pointer}.salon-review-dialog button.secondary{background:#263c56;border-color:#536981}',
'.salon-review-actions{display:flex;gap:9px;flex-wrap:wrap;margin-top:14px}.salon-review-status{min-height:1.4em;margin:10px 0 0!important;font-size:.88rem}.salon-review-status.error{color:#ffb7b7}.salon-review-status.success{color:#9de3b7}.salon-review-login{padding:12px;border:1px solid #527294;border-radius:12px;background:#102744}',
'@media(max-width:520px){.salon-review-dialog{padding:17px}.salon-review-actions{display:grid;grid-template-columns:1fr}.salon-review-actions button{width:100%}}'
].join('');
document.head.appendChild(style);

const dialog = document.createElement('dialog');
dialog.id = 'salonReviewDialog';
dialog.className = 'salon-review-dialog';
dialog.setAttribute('aria-labelledby', 'salonReviewTitle');
dialog.innerHTML = [
'<h2 id="salonReviewTitle">Avaliar salão</h2>',
'<p id="salonReviewIntro">Partilha uma experiência verdadeira para ajudar outros clientes.</p>',
'<div id="salonReviewLogin" class="salon-review-login" hidden><p>Para enviar uma avaliação, entra primeiro na tua conta gratuita do MOZ SALÕES.</p><div class="salon-review-actions"><button type="button" id="salonReviewLoginButton">Entrar / Criar conta</button><button type="button" class="secondary" id="salonReviewLoginCancel">Agora não</button></div></div>',
'<form id="salonReviewForm"><label for="salonReviewRating">Classificação</label><select id="salonReviewRating" required><option value="">Escolher classificação</option><option value="5">★★★★★ — Excelente</option><option value="4">★★★★☆ — Muito bom</option><option value="3">★★★☆☆ — Bom</option><option value="2">★★☆☆☆ — A melhorar</option><option value="1">★☆☆☆☆ — Fraco</option></select>',
'<label for="salonReviewComment">Comentário (opcional)</label><textarea id="salonReviewComment" maxlength="1000" placeholder="Conta como foi o atendimento. Não incluas dados pessoais."></textarea>',
'<p id="salonReviewStatus" class="salon-review-status" role="status" aria-live="polite"></p><div class="salon-review-actions"><button type="submit" id="salonReviewSubmit">Enviar avaliação</button><button type="button" class="secondary" id="salonReviewCancel">Cancelar</button></div></form>'
].join('');
document.body.appendChild(dialog);

let activeSalonId = null;
let reviewRows = [];
let reviewLoadStarted = false;
function setStatus(message, type = '') {
  const status = document.getElementById('salonReviewStatus');
  if (!status) return;
  status.textContent = message;
  status.className = 'salon-review-status' + (type ? ' ' + type : '');
}
function openDialog() {
  if (typeof dialog.showModal === 'function') dialog.showModal();
  else dialog.setAttribute('open', '');
}
function closeDialog() {
  if (typeof dialog.close === 'function') dialog.close();
  else dialog.removeAttribute('open');
}
function findSalonCard(salonId) {
  return [...document.querySelectorAll('.salon-card[data-salon-id]')].find(card => card.dataset.salonId === salonId);
}
function makeReviewWidget(salonId) {
  const rows = reviewRows.filter(row => row.salon_id === salonId);
  const average = rows.length ? rows.reduce((sum, row) => sum + Number(row.rating || 0), 0) / rows.length : 0;
  const widget = document.createElement('section');
  widget.className = 'salon-review-widget';
  widget.setAttribute('aria-label', 'Avaliações de clientes');
  const summary = document.createElement('div');
  summary.className = 'salon-review-summary';
  const score = document.createElement('div');
  score.className = 'salon-review-score';
  const stars = document.createElement('span');
  stars.className = 'salon-review-stars';
  stars.setAttribute('aria-label', rows.length ? average.toFixed(1).replace('.', ',') + ' em 5 estrelas' : 'Sem avaliações publicadas');
  stars.textContent = rows.length ? '★'.repeat(Math.round(average)) + '☆'.repeat(5 - Math.round(average)) : '☆☆☆☆☆';
  const detail = document.createElement('span');
  detail.className = 'salon-review-count';
  detail.textContent = rows.length ? average.toFixed(1).replace('.', ',') + '/5 · ' + rows.length + (rows.length === 1 ? ' avaliação' : ' avaliações') : 'Ainda sem avaliações publicadas';
  score.append(stars, document.createTextNode(' '), detail);
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'salon-review-open';
  button.dataset.reviewOpen = salonId;
  button.textContent = 'Avaliar este salão';
  summary.append(score, button);
  widget.appendChild(summary);
  const comments = rows.filter(row => String(row.comment || '').trim()).slice(0, 2);
  if (comments.length) {
    const list = document.createElement('div');
    list.className = 'salon-review-comments';
    comments.forEach(row => {
      const p = document.createElement('p');
      p.className = 'salon-review-comment';
      p.textContent = '“' + String(row.comment).trim().slice(0, 220) + '”';
      list.appendChild(p);
    });
    widget.appendChild(list);
  }
  const note = document.createElement('small');
  note.className = 'salon-review-note';
  note.textContent = 'Só são mostradas avaliações aprovadas pela equipa.';
  widget.appendChild(note);
  return widget;
}
function decorateCards() {
  document.querySelectorAll('.salon-card[data-salon-id]').forEach(card => {
    const salonId = card.dataset.salonId;
    if (!salonId || !card.querySelector('h3')) return;
    const existing = card.querySelector('.salon-review-widget');
    const widget = makeReviewWidget(salonId);
    if (existing) existing.replaceWith(widget);
    else card.querySelector('h3').insertAdjacentElement('afterend', widget);
  });
}
function readReviewCache() {
  try {
    const cached = JSON.parse(localStorage.getItem(REVIEW_CACHE_KEY) || 'null');
    return cached && Array.isArray(cached.rows) ? cached : null;
  } catch {
    return null;
  }
}
function writeReviewCache(rows) {
  try {
    localStorage.setItem(REVIEW_CACHE_KEY, JSON.stringify({ savedAt: Date.now(), rows }));
  } catch (error) {
    console.warn('Não foi possível guardar a cache local das avaliações:', error);
  }
}
async function loadReviews() {
  if (reviewLoadStarted) {
    decorateCards();
    return;
  }
  reviewLoadStarted = true;
  const cached = readReviewCache();
  if (cached && Date.now() - Number(cached.savedAt || 0) < REVIEW_CACHE_TTL) {
    reviewRows = cached.rows;
    decorateCards();
    return;
  }
  try {
    const { data, error } = await publicClient.from('reviews')
      .select('salon_id,rating,comment,created_at')
      .eq('status', 'published')
      .order('created_at', { ascending: false })
      .limit(500);
    if (error) throw error;
    reviewRows = Array.isArray(data) ? data : [];
    writeReviewCache(reviewRows);
  } catch (error) {
    console.warn('Avaliações públicas temporariamente indisponíveis:', error?.message || error);
    reviewRows = cached?.rows || [];
  }
  decorateCards();
}
async function openReview(salonId) {
  if (!salonId || !findSalonCard(salonId)) return;
  activeSalonId = salonId;
  const card = findSalonCard(salonId);
  document.getElementById('salonReviewTitle').textContent = 'Avaliar ' + (card.querySelector('h3')?.textContent || 'salão');
  document.getElementById('salonReviewForm').hidden = false;
  document.getElementById('salonReviewLogin').hidden = true;
  document.getElementById('salonReviewForm').reset();
  document.getElementById('salonReviewSubmit').hidden = false;
  setStatus('');
  openDialog();
  try {
    const { data, error } = await authClient.auth.getSession();
    if (error) throw error;
    if (!data?.session?.user?.id) {
      document.getElementById('salonReviewForm').hidden = true;
      document.getElementById('salonReviewLogin').hidden = false;
    }
  } catch (error) {
    document.getElementById('salonReviewForm').hidden = true;
    document.getElementById('salonReviewLogin').hidden = false;
    setStatus('Não foi possível verificar a sessão. Entra novamente na tua conta.', 'error');
  }
}
document.addEventListener('click', event => {
  const button = event.target.closest('[data-review-open]');
  if (button) openReview(button.dataset.reviewOpen);
});
document.getElementById('salonReviewLoginButton').addEventListener('click', () => {
  closeDialog();
  document.getElementById('ownerNav')?.click();
});
document.getElementById('salonReviewLoginCancel').addEventListener('click', closeDialog);
document.getElementById('salonReviewCancel').addEventListener('click', closeDialog);
dialog.addEventListener('click', event => { if (event.target === dialog) closeDialog(); });
document.getElementById('salonReviewForm').addEventListener('submit', async event => {
  event.preventDefault();
  if (!activeSalonId) return;
  const rating = Number(document.getElementById('salonReviewRating').value);
  const comment = document.getElementById('salonReviewComment').value.trim();
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    setStatus('Escolhe uma classificação entre 1 e 5 estrelas.', 'error');
    return;
  }
  if (comment.length > 1000) {
    setStatus('O comentário não pode ultrapassar 1000 caracteres.', 'error');
    return;
  }
  const button = document.getElementById('salonReviewSubmit');
  button.disabled = true;
  button.textContent = 'A enviar…';
  try {
    const { data, error: sessionError } = await authClient.auth.getSession();
    if (sessionError) throw sessionError;
    const customerId = data?.session?.user?.id;
    if (!customerId) {
      document.getElementById('salonReviewForm').hidden = true;
      document.getElementById('salonReviewLogin').hidden = false;
      return;
    }
    const { error } = await authClient.from('reviews').insert({ salon_id: activeSalonId, customer_id: customerId, rating, comment: comment || null });
    if (error) {
      if (error.code === '23505') throw new Error('Já enviaste uma avaliação para este salão. Cada conta pode avaliar cada salão uma vez.');
      throw error;
    }
    setStatus('Avaliação enviada para moderação. Só será apresentada publicamente depois de aprovada pela equipa.', 'success');
    document.getElementById('salonReviewForm').reset();
    document.getElementById('salonReviewSubmit').hidden = true;
  } catch (error) {
    setStatus('Não foi possível enviar a avaliação: ' + (error?.message || 'erro desconhecido'), 'error');
  } finally {
    button.disabled = false;
    if (!button.hidden) button.textContent = 'Enviar avaliação';
  }
});
const results = document.getElementById('results');
if (results && typeof MutationObserver !== 'undefined') new MutationObserver(decorateCards).observe(results, { childList: true });
document.addEventListener('moz-directory-ready', loadReviews);
if (window.mozDirectoryReady) loadReviews();
})();