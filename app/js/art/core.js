// Shared helpers of the drawings, copied from the approved gallery (docs/superpowers/specs/reference/drawings-gallery.html).
export { esc } from '../util.js';

export const ACCENT = { business: '#FFC56B', money: '#7FE3FF', mind: '#FF9B5E', science: '#FFD27A', history: '#E9C27A', society: '#FF9BE0', tech: '#8FE3C0', health: '#D8F26B', culture: '#C93A22', nature: '#7CF0C9' };
export const rng = s => { let h = 1779033703 ^ s.length; for (const ch of s) { h = Math.imul(h ^ ch.charCodeAt(0), 3432918353); h = h << 13 | h >>> 19; } return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; };
let U = 0;
export const uid = () => 'u' + (U++);
export const S = inner => `<svg viewBox="0 -118 390 1080" preserveAspectRatio="xMidYMin slice">${inner}</svg>`;
export const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
export const lt = (c, t) => mix(c, '#ffffff', t);
export const dk = (c, t) => mix(c, '#000000', t);
export const f1 = n => n.toFixed(1);
export const SERIF = "ui-serif,'New York',Newsreader,Georgia,serif";
export const year = c => /^\d{4}$/.test(c.big) ? +c.big : null;

export const VARS = ['tone', 'accent', 'chrome', 'glass'];
export const pal = (c, fam, v) => {
  const A = ACCENT[fam] || '#FFD66B';
  return {
    tone: { v, hi: lt(c, .7), mid: lt(c, .15), lo: dk(c, .5), line: '#ffffff', tint: c, k: 0, op: 1 },
    accent: { v, hi: lt(A, .55), mid: A, lo: dk(A, .45), line: A, tint: A, k: .32, op: 1 },
    chrome: { v, hi: '#ffffff', mid: '#aeb6c2', lo: '#3c434e', line: '#e3e8ee', tint: '#9aa3b2', k: .5, op: 1 },
    glass: { v, hi: '#ffffff', mid: lt(c, .6), lo: lt(c, .22), line: '#ffffff', tint: '#ffffff', k: .12, op: .5 },
  }[v];
};
export const PT = x => x.p || pal(x.c, x.fam, 'tone');
export const metal = id => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="390" y2="420"><stop offset="0" stop-color="#ffffff"/><stop offset=".3" stop-color="#8a93a1"/><stop offset=".5" stop-color="#f4f6f9"/><stop offset=".72" stop-color="#5f6876"/><stop offset="1" stop-color="#e3e8ee"/></linearGradient>`;
export const baseOf = x => mix(x.c, PT(x).tint, PT(x).k);
export const floatStyle = (r, a = 3.5, b = 3) => `transform-box:fill-box;transform-origin:center;animation:float ${(a + r() * b).toFixed(1)}s ease-in-out ${(-r() * 4).toFixed(1)}s infinite alternate`;
export const iso = (ox, oy, s) => (i, j, h = 0) => [ox + (i - j) * s * .866, oy + (i + j) * s * .5 - h];
export const poly = pts => 'M' + pts.map(([a, b]) => `${f1(a)} ${f1(b)}`).join('L') + 'Z';

// Extra grain on paper-like drawings (default .1).
export const GRAIN = { stamp: .2, timeline: .2, engraving: .2, map: .2, column: .2, painted: .16, stage: .14, bands: .16 };
