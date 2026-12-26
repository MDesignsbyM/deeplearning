// The deep-dive sheet: hero, sections, sources and actions.
import { esc, safeUrl } from '../util.js';
import { svg } from './icons.js';
import { chipText } from './card.js';

const DEEP_TIMEOUT_MS = 10000;
const DRAG_CLOSE_PX = 90;
let ui = null, token = 0, current = null;

function build() {
  const app = document.getElementById('app');
  app.insertAdjacentHTML('beforeend', `<div class="scrim"></div>
    <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="shtitle">
      <div class="shtop"><span class="grab" aria-hidden="true"></span><button class="shclose" aria-label="Close">${svg('less')}</button></div>
      <div class="shbody"></div>
    </div>`);
  const sheet = app.querySelector('.sheet'), scrim = app.querySelector('.scrim'), top = sheet.querySelector('.shtop');
  scrim.addEventListener('click', closeSheet);
  sheet.querySelector('.shclose').addEventListener('click', closeSheet);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && sheet.classList.contains('on')) closeSheet(); });
  let y0 = 0, dy = 0, dragging = false;
  top.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    dragging = true; y0 = e.clientY; dy = 0; top.setPointerCapture(e.pointerId); sheet.classList.add('drag');
  });
  top.addEventListener('pointermove', e => { if (dragging) { dy = Math.max(0, e.clientY - y0); sheet.style.transform = `translateY(${dy}px)`; } });
  const end = () => { if (!dragging) return; dragging = false; sheet.classList.remove('drag'); sheet.style.transform = ''; if (dy > DRAG_CLOSE_PX) closeSheet(); };
  top.addEventListener('pointerup', end); top.addEventListener('pointercancel', end);
  sheet.querySelector('.shbody').addEventListener('click', e => {
    const b = e.target.closest('button[data-sheet]');
    if (!b || !current) return;
    const h = current.handlers;
    const card = h.getCard();
    if (b.dataset.sheet === 'deeper') card.reaction === 'like' ? h.unlike() : h.like();
    if (b.dataset.sheet === 'save') card.saved ? h.unsave() : h.save();
    if (b.dataset.sheet === 'less') { if (card.reaction !== 'less') h.less(); closeSheet(); }
  });
  return { sheet, scrim, body: sheet.querySelector('.shbody') };
}

function buttonsHTML(card) {
  const liked = card.reaction === 'like';
  return `<div class="shbtns">
    <button class="primary" data-sheet="deeper" aria-pressed="${liked}">${liked ? 'Queued for tonight' : 'Research more on this tonight'}</button>
    <button class="secondary" data-sheet="save" aria-pressed="${!!card.saved}">${card.saved ? 'Saved' : 'Save'}</button>
    <button class="secondary" data-sheet="less">Less</button>
  </div>`;
}

function deepHTML(deep) {
  if (!deep || !Array.isArray(deep.sections)) return `<p class="note">Details aren't available for this card.</p>`;
  // Each line of a body is its own paragraph (the run writes blank lines between paragraphs).
  const paras = body => String(body ?? '').split(/\n+/).map(t => t.trim()).filter(Boolean).map(t => `<p>${esc(t)}</p>`).join('');
  const sections = deep.sections.map(s => `<h3>${esc(s?.heading)}</h3>${paras(s?.body)}`).join('');
  const sources = (Array.isArray(deep.sources) ? deep.sources : []).map(s => {
    const url = safeUrl(s?.url);
    return `<li>${url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(s.title || url)}</a>` : esc(s?.title || 'Source')}</li>`;
  }).join('');
  return sections + (sources ? `<h3>Sources</h3><ul class="src">${sources}</ul>` : '');
}

// handlers: { getCard(), like(), unlike(), save(), unsave(), less(), onClose()? }
export function openSheet(card, meta, deepPromise, handlers) {
  ui ||= build();
  const mine = ++token;
  current = { id: card.id, handlers };
  ui.body.innerHTML = `<div class="hero" style="--c:${esc(meta.color)};--t:${esc(meta.ink)}">
      <span class="chip">${esc(chipText(card, meta))}</span>
      <div class="big" aria-hidden="true">${esc(card.big)}</div>
      <h2 id="shtitle">${esc(card.title)}</h2>
    </div>
    <div class="deep"><p class="note">Loading the details</p></div>
    ${buttonsHTML(card)}`;
  ui.body.scrollTop = 0;
  ui.scrim.classList.add('on');
  ui.sheet.classList.add('on');
  ui.sheet.querySelector('.shclose').focus({ preventScroll: true });
  const timeout = new Promise(r => setTimeout(() => r(null), DEEP_TIMEOUT_MS));
  Promise.race([Promise.resolve(deepPromise).catch(() => null), timeout]).then(deep => {
    if (mine !== token) return;
    ui.body.querySelector('.deep').innerHTML = deepHTML(deep);
  });
  return { id: card.id, refresh: () => refreshSheet(card.id) };
}

export function refreshSheet(id) {
  if (!ui || !current || current.id !== id || !ui.sheet.classList.contains('on')) return;
  const box = ui.body.querySelector('.shbtns');
  box.outerHTML = buttonsHTML(current.handlers.getCard());
}

export const sheetOpenFor = () => (ui?.sheet.classList.contains('on') ? current?.id ?? null : null);

export function closeSheet() {
  if (!ui) return;
  token++;
  const onClose = current?.handlers.onClose;
  current = null;
  ui.scrim.classList.remove('on');
  ui.sheet.classList.remove('on');
  onClose?.();
}
