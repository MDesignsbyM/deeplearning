// Picks a card's art and draws it (design 7.4, 7.4b and 7.5; values from the approved mockup).
import { GENERAL_IDS, HISTORY_IDS, subjectOrNone } from './menu.js';
import { VARS, pal, rng, year } from './core.js';
import { D } from './drawings/index.js';

// FNV-1a: the same card always gets the same backdrop.
export const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

const LOOK = { tech: 'numeric', business: 'editorial', mind: 'soft', culture: 'gallery' };
const HISTORY = new Set(HISTORY_IDS);
export const lookFor = (fam, d) => (HISTORY.has(d) ? 'archive' : LOOK[fam] || '');
export const LOOKS = [...Object.values(LOOK), 'archive'];

// Big word size in px by its length in characters; an empty word takes the largest size.
const SIZES = [120, 120, 120, 108, 100, 84, 72, 64, 60];
export const bigSize = big => SIZES[Math.min(8, [...String(big ?? '')].length)];

// card: {id, drawing, big}; meta: topicMeta(topic). opts.force and opts.variant pick a drawing and color for checks.
export function resolveArt(card, meta, { force, variant } = {}) {
  const id = String(card.id ?? '');
  let picked = force ?? subjectOrNone(card.drawing);
  // A timeline marks the year in big: without one it would mark a wrong date, so it takes a backdrop.
  if (!force && picked === 'timeline' && year(card) === null) picked = 'none';
  const general = picked === 'none' || GENERAL_IDS.includes(picked);
  const d = general ? (GENERAL_IDS.includes(picked) ? picked : GENERAL_IDS[hash(id) % GENERAL_IDS.length]) : picked;
  // The color comes from the hash's high bits: its low bits repeat the backdrop's, which left 12 of the 48 pairs.
  const v = general ? (variant ?? VARS[(hash(id + ':v') >>> 16) % VARS.length]) : null;
  const dark = meta.ink === '#000';
  const fam = meta.fam || 'custom';
  let p;
  if (v) {
    p = pal(meta.color, dark ? 'culture' : fam, v);
    if (dark && (v === 'tone' || v === 'glass' || v === 'chrome')) p = { ...p, line: '#141414' };
  }
  const x = { c: meta.color, fam, p, big: String(card.big ?? ''), topic: String(meta.name ?? ''), dark };
  return { d, v, look: lookFor(fam, d), dark, seed: d + id, x };
}

// The art's markup. On yellow (dark ink) the white lines and the stamp's cream turn dark.
export function artSVG(art) {
  let s = D[art.d](art.x, rng(art.seed));
  // The mint accent turns the yellow cards' red, pale token text turns dark, and the class lets
  // art.css darken colors it sets itself (digits, the lit token).
  if (art.dark) {
    s = s.replace(/"#fff"/g, '"#141414"').replace(/#ffe7d6/gi, '#3a2410').replace(/#8fe3c0/gi, '#C93A22').replace(/#e6edf3/gi, '#141414')
      .replace('<svg ', '<svg class="ink-dark-art" ');
  }
  return s;
}
