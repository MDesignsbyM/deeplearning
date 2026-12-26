// The deep-dive sheet: the card's art as a hero, sections (Words to know as a glossary), sources, one pinned row of actions.
import { esc, safeUrl } from '../util.js';
import { svg } from './icons.js';
import { chipText } from './card.js';
import { resolveArt, artSVG, bigSize } from '../art/render.js';
import { fitBig } from './fit.js';
import { GRAIN } from '../art/core.js';
import { LOW } from '../art/lows.js';
import { setBalance } from '../art/motion.js';

const DEEP_TIMEOUT_MS = 10000;
const DRAG_CLOSE_PX = 90;
// The hero's drawing is a full card (390 wide) scaled to the sheet's width, never below 80%, behind the text.
const CARD_W = 390, HERO_MIN_SCALE = .8;
const GLOSSARY = /^words to know$/i;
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
  addEventListener('resize', () => { if (sheet.classList.contains('on')) sizeHero(); });
  return { sheet, scrim, body: sheet.querySelector('.shbody') };
}

// One row, pinned to the bottom of the sheet (the owner's mockup change).
function buttonsHTML(card) {
  return `<div class="shbtns">
    <button class="sq" data-sheet="deeper" aria-pressed="${card.reaction === 'like'}" aria-label="Research more on this tonight">${svg('heart')}More</button>
    <button class="sq" data-sheet="save" aria-pressed="${!!card.saved}">${svg('save')}${card.saved ? 'Saved' : 'Save'}</button>
    <button class="sq" data-sheet="less">${svg('less')}Less</button>
  </div>`;
}

// "Term: what it means." per line (night-run.md); a line without a colon stays a plain line.
function glossHTML(body) {
  const rows = String(body ?? '').split(/\n+/).map(l => l.trim()).filter(Boolean).map(l => {
    const i = l.indexOf(':');
    return i > 0 ? `<div><dt>${esc(l.slice(0, i).trim())}</dt><dd>${esc(l.slice(i + 1).trim())}</dd></div>` : `<div><dd>${esc(l)}</dd></div>`;
  });
  return `<dl class="gloss sq">${rows.join('')}</dl>`;
}

function deepHTML(deep) {
  if (!deep || !Array.isArray(deep.sections)) return `<p class="note">Details aren't available for this card.</p>`;
  // Each line of a body is its own paragraph (the run writes blank lines between paragraphs).
  const paras = body => String(body ?? '').split(/\n+/).map(t => t.trim()).filter(Boolean).map(t => `<p>${esc(t)}</p>`).join('');
  const sections = deep.sections.map(s => `<h3>${esc(s?.heading)}</h3>${GLOSSARY.test(String(s?.heading ?? '').trim()) ? glossHTML(s?.body) : paras(s?.body)}`).join('');
  const sources = (Array.isArray(deep.sources) ? deep.sources : []).map(s => {
    const url = safeUrl(s?.url);
    return `<li>${url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${svg('link')}<span>${esc(s.title || url)}</span></a>` : `<span>${esc(s?.title || 'Source')}</span>`}</li>`;
  }).join('');
  return sections + (sources ? `<h3>Sources</h3><ul class="src">${sources}</ul>` : '');
}

// The hero's drawing scale and big word follow the sheet's width: on open, and when the phone rotates.
function sizeHero() {
  const hart = ui?.body.querySelector('.hart'), big = ui?.body.querySelector('.hero .big');
  if (!hart) return;
  hart.style.setProperty('--hk', Math.max(HERO_MIN_SCALE, hart.clientWidth / CARD_W).toFixed(3));
  big?.style.removeProperty('font-size'); // start again from the styled size, then shrink only if it overflows
  fitBig(big);
}

// handlers: { getCard(), like(), unlike(), save(), unsave(), less(), onClose()? }
export function openSheet(card, meta, deepPromise, handlers) {
  ui ||= build();
  const mine = ++token;
  current = { id: card.id, handlers };
  const art = resolveArt(card, meta);
  const look = [art.look, art.dark && 'ink-dark'].filter(Boolean).join(' ');
  const vars = `--c:${esc(meta.color)};--t:${esc(meta.ink)};--bs:${bigSize(card.big)}px${GRAIN[art.d] ? `;--g:${GRAIN[art.d]}` : ''}${art.d in LOW ? `;--low:${LOW[art.d]}` : ''}`;
  // The hero's art is a still card: no .live, so nothing in it moves.
  ui.body.innerHTML = `<div class="hero sq ${look}" style="${vars}">
      <div class="hart" aria-hidden="true"><div class="mc"><div class="c" data-d="${art.d}" style="${vars}"><div class="world">${artSVG(art)}</div></div></div></div>
      <div class="grain"></div><div class="hshade"></div>
      <div class="htext"><span class="chip glass">${esc(chipText(card, meta))}</span><div class="big" aria-hidden="true">${esc(card.big)}</div><h2 id="shtitle">${esc(card.title)}</h2></div>
    </div>
    <div class="deep ${look}"><p class="note">Loading the details</p></div>
    ${buttonsHTML(card)}`;
  const hart = ui.body.querySelector('.hart');
  sizeHero();
  if (art.d === 'balance') setBalance(hart, -6);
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
