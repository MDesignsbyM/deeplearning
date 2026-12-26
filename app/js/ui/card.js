// Card markup. Every value from storage goes through esc().
import { esc, safeUrl } from '../util.js';
import { svg } from './icons.js';
import { resolveArt, artSVG, bigSize, LOOKS } from '../art/render.js';
import { GRAIN, S } from '../art/core.js';
import { LOW } from '../art/lows.js';

const KIND_LABEL = { read: 'Read', review: 'Review', encore: 'Seen before' };

export const pressed = (card, act) =>
  act === 'save' ? !!card.saved : act === 'like' ? card.reaction === 'like' : card.reaction === 'less';

function railButton(card, act, icon, label) {
  return `<button data-act="${act}" aria-pressed="${pressed(card, act)}" aria-label="${label}: ${esc(card.title)}"><span class="ic glass">${svg(icon)}</span>${label}</button>`;
}

export const chipText = (card, meta, kind) =>
  [KIND_LABEL[kind], meta.name, `${Number(card.minutes) || 1} min`].filter(Boolean).join(' \u00b7 ');

// The card's art is drawn later, only near the screen (feed-scroll.js); .world starts empty.
export function cardHTML(card, meta, kind = 'fresh') {
  const art = resolveArt(card, meta);
  const cls = ['c', art.look, art.dark && 'ink-dark'].filter(Boolean).join(' ');
  const grain = GRAIN[art.d] ? `;--g:${GRAIN[art.d]}` : '';
  const low = art.d in LOW ? `;--low:${LOW[art.d]}` : '';
  return `<article class="${cls}" data-id="${esc(card.id)}" data-kind="${esc(kind)}" data-d="${art.d}" style="--c:${esc(meta.color)};--t:${esc(meta.ink)};--bs:${bigSize(card.big)}px${grain}${low}">
    <div class="world" aria-hidden="true"></div><div class="cshade"></div><div class="grain"></div>
    <div class="body">
      <div class="big" aria-hidden="true">${esc(card.big)}</div>
      <span class="chip glass">${esc(chipText(card, meta, kind))}</span>
      <h2>${esc(card.title)}</h2>
      <p class="hook">${esc(card.hook)}</p>
      <button class="hint" data-open>${svg('up')}Tap for the deep dive</button>
    </div>
    <div class="rail">${railButton(card, 'like', 'heart', 'More')}${railButton(card, 'save', 'save', 'Save')}${railButton(card, 'less', 'less', 'Less')}</div>
  </article>`;
}

export function endCardHTML({ hasAnyCards, taskUrl }) {
  const url = safeUrl(taskUrl);
  const link = url ? `<p><a href="${esc(url)}" target="_blank" rel="noopener">Research now</a></p>` : '';
  const body = hasAnyCards
    ? `<h2>You're all caught up</h2><p>New cards arrive tonight. Want some sooner?</p>${link}`
    : `<h2>Your first cards arrive tonight.</h2><p>Claude researches your topics while you sleep.</p>${link}`;
  return `<article class="c end"><div class="world" aria-hidden="true"></div><div class="grain"></div><div class="body">${body}</div></article>`;
}

// The end card's night sky (drawn near the screen, like card art). Stars twinkle only while the card is live.
const STARS = [[60, 120], [140, 90], [250, 140], [310, 70], [200, 60], [96, 210], [330, 200]];
export const endArtSVG = () => S(STARS.map(([x, y], i) =>
  `<circle class="an" cx="${x}" cy="${y}" r="2" fill="#fff" style="animation:blink ${(2 + i * .5).toFixed(1)}s ease-in-out ${(-i * .4).toFixed(1)}s infinite"/>`).join('')
  + '<circle cx="236" cy="250" r="56" fill="#fff" fill-opacity=".92"/><circle cx="262" cy="232" r="52" fill="#151517"/><circle cx="236" cy="250" r="96" fill="#fff" fill-opacity=".04"/>');

// Swipe-stack card: stamps instead of the rail. depth 0 is the top card.
// A still, scaled-down card (Saved thumbnails and the Settings peek): its drawing only, never animated.
export function miniCardHTML(card, meta, cls) {
  const art = resolveArt(card, meta);
  return `<span class="${cls} sq" style="--c:${esc(meta.color)};--t:${esc(meta.ink)}" aria-hidden="true"><span class="mc"><span class="c" data-d="${art.d}" style="--c:${esc(meta.color)};--t:${esc(meta.ink)}${GRAIN[art.d] ? `;--g:${GRAIN[art.d]}` : ''}"><span class="world">${artSVG(art)}</span><span class="grain"></span></span></span></span>`;
}

// A swipe card: the same layers as a feed card, with stamps and no rail. Only three exist at once, so the art is drawn here.
export function swipeCardHTML(card, meta, kind, depth) {
  const art = resolveArt(card, meta);
  const cls = ['sc', 'sq', `s${depth}`, art.look, art.dark && 'ink-dark'].filter(Boolean).join(' ');
  const grain = GRAIN[art.d] ? `;--g:${GRAIN[art.d]}` : '';
  return `<article class="${cls}" data-id="${esc(card.id)}" data-d="${art.d}" style="--c:${esc(meta.color)};--t:${esc(meta.ink)};--bs:${bigSize(card.big)}px${grain}">
    <span class="stamp yes" aria-hidden="true">More like this</span><span class="stamp no" aria-hidden="true">Less</span>
    <div class="world" aria-hidden="true">${artSVG(art)}</div><div class="cshade"></div><div class="grain"></div>
    <div class="body">
      <div class="big" aria-hidden="true">${esc(card.big)}</div>
      <span class="chip glass">${esc(chipText(card, meta, kind))}</span>
      <h2>${esc(card.title)}</h2>
      <p class="hook">${esc(card.hook)}</p>
      <span class="hint">${svg('up')}Tap for the deep dive</span>
    </div>
  </article>`;
}

// A card built with one drawing and redrawn with another (a retag while the feed is open): the attributes
// cardHTML set from the old drawing follow the new one, so the motion loop and the styles see the drawing shown.
export function syncCardArt(el, art) {
  if (el.dataset.d === art.d) return;
  el.classList.remove(...LOOKS, 'ink-dark');
  for (const c of [art.look, art.dark && 'ink-dark']) if (c) el.classList.add(c);
  el.dataset.d = art.d;
  if (GRAIN[art.d]) el.style.setProperty('--g', String(GRAIN[art.d])); else el.style.removeProperty('--g');
  if (art.d in LOW) el.style.setProperty('--low', String(LOW[art.d])); else el.style.removeProperty('--low');
}
