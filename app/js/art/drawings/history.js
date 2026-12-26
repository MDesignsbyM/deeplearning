// history drawings, copied from the approved gallery (docs/superpowers/specs/reference/drawings-gallery.html).
// Each takes the card's art data x = {c, fam, p, big, topic, dark} and a random source r, and returns its background.
import { esc, uid, S, f1, SERIF, year } from '../core.js';

const D = {};
D.stamp = (c, r) => {
  const id = uid(), y = year(c) || '', ring = `${c.topic.toUpperCase()} ✶ ${y} ✶ `, fs = Math.min(11, 200 / [...ring].length).toFixed(1);
  return `<div class="paper"></div>` + S(`<defs><path id="${id}" d="M318 245m-36 0a36 36 0 1 1 72 0a36 36 0 1 1-72 0"/></defs><g transform="rotate(-14 318 245)" fill="none" stroke="#ffe7d6" stroke-opacity=".5"><circle cx="318" cy="245" r="48" stroke-width="2.2"/><circle cx="318" cy="245" r="26" stroke-width="1.1"/><text font-family="${SERIF}" font-size="${fs}" letter-spacing="1.2" fill="#ffe7d6" fill-opacity=".55" stroke="none"><textPath href="#${id}">${esc(ring)}</textPath></text><text x="318" y="250" text-anchor="middle" font-family="${SERIF}" font-size="13" font-weight="600" fill="#ffe7d6" fill-opacity=".55" stroke="none">${y}</text></g>`);
};
D.timeline = c => {
  const yr = year(c) || 1974, y0 = Math.floor((yr - 25) / 10) * 10, X = v => 30 + (v - y0) * 330 / 50; let t = '';
  for (let v = y0; v <= y0 + 50; v++) { const big = v % 10 === 0; t += `<path d="M${f1(X(v))} ${big ? 286 : 293}V300" stroke="#ffe7d6" stroke-opacity="${big ? .7 : .35}"/>`; if (big) t += `<text x="${f1(X(v))}" y="326" text-anchor="middle" font-family="${SERIF}" font-size="14" fill="#ffe7d6" fill-opacity=".7">${v}</text>`; }
  const x = X(yr);
  return `<div class="paper"></div>` + S(`<rect x="${f1(X(yr - 3))}" y="288" width="${f1(X(yr + 3) - X(yr - 3))}" height="24" fill="#ffe7d6" fill-opacity=".12"/><path d="M24 300H366" stroke="#ffe7d6" stroke-opacity=".75" stroke-width="2"/>${t}<path d="M${f1(x)} 300V214" stroke="#ffe7d6" stroke-width="2"/><circle cx="${f1(x)}" cy="206" r="16" fill="none" stroke="#ffe7d6" stroke-opacity=".5"/><circle cx="${f1(x)}" cy="206" r="8" fill="#ffe7d6"/>`);
};
D.engraving = () => {
  const cx = 272, cy = 236; let p = '';
  for (let j = 0; j < 30; j++) { let d = ''; for (let i = 0; i < 144; i++) { const a = i / 144 * 6.2832, R = 80 + j * 2.6 + 14 * Math.sin(9 * a + j * .21); d += (i ? 'L' : 'M') + f1(R * Math.cos(a)) + ' ' + f1(R * Math.sin(a)); } p += `<path d="${d}Z"/>`; }
  for (let j = 0; j < 12; j++) { let d = ''; for (let i = 0; i < 144; i++) { const a = i / 144 * 6.2832, R = 44 * (1 + .45 * Math.sin(6 * a + j * .52)); d += (i ? 'L' : 'M') + f1(R * Math.cos(a)) + ' ' + f1(R * Math.sin(a)); } p += `<path d="${d}Z"/>`; }
  let lines = ''; for (let y = 60; y < 520; y += 4) lines += `M0 ${y}H390`;
  return `<div class="paper"></div>` + S(`<path d="${lines}" stroke="#ffe7d6" stroke-opacity=".05"/><g transform="translate(${cx} ${cy})"><g class="an" fill="none" stroke="#ffe7d6" stroke-opacity=".3" stroke-width=".8" style="animation:spin 180s linear infinite">${p}</g></g>`);
};
D.map = (c, r) => {
  const land = (cx, cy, R, k) => { let d = ''; for (let i = 0; i < 60; i++) { const a = i / 60 * 6.2832, q = R * (1 + .22 * Math.sin(3 * a + k) + .12 * Math.sin(7 * a + 2 * k) + .06 * Math.sin(13 * a + k * 3)); d += (i ? 'L' : 'M') + f1(cx + q * Math.cos(a)) + ' ' + f1(cy + q * .8 * Math.sin(a)); } return d + 'Z'; };
  const rid = uid(), route = 'M96 186 C 70 270, 140 336, 214 304 S 326 238, 318 206';
  let grid = ''; for (let X = 30; X < 390; X += 60) grid += `M${X} 40V360`; for (let Y = 60; Y < 360; Y += 60) grid += `M0 ${Y}H390`;
  let star = ''; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832 - Math.PI / 2, q = i % 4 === 0 ? 32 : i % 2 === 0 ? 18 : 8; star += (i ? 'L' : 'M') + f1(318 + q * Math.cos(a)) + ' ' + f1(104 + q * Math.sin(a)); }
  return `<div class="paper"></div>` + S(`<path d="${grid}" stroke="#ffe7d6" stroke-opacity=".1"/><g fill="#ffe7d6" fill-opacity=".1" stroke="#ffe7d6" stroke-opacity=".55" stroke-width="1.4"><path d="${land(34, 150, 92, r() * 6)}"/><path d="${land(380, 262, 84, r() * 6)}"/></g><path id="${rid}" d="${route}" fill="none" stroke="#ffe7d6" stroke-opacity=".8" stroke-width="2.2" stroke-dasharray="2 8" stroke-linecap="round"/><circle class="ship" data-path="${rid}" cx="96" cy="186" r="6" fill="#ffe7d6"/><circle cx="318" cy="104" r="38" fill="none" stroke="#ffe7d6" stroke-opacity=".45"/><path d="${star}Z" fill="#ffe7d6" fill-opacity=".55"/><text x="318" y="56" text-anchor="middle" font-family="${SERIF}" font-size="13" font-weight="600" fill="#ffe7d6" fill-opacity=".7">N</text>`);
};
D.column = () => {
  const cx = 222, w = 232, top = 96, x0 = cx - w / 2, x1 = cx + w / 2; let s = '';
  s += `<path d="M${x0 - 8} ${top + 48}L${cx} ${top}L${x1 + 8} ${top + 48}Z"/><path d="M${x0 + 22} ${top + 40}L${cx} ${top + 14}L${x1 - 22} ${top + 40}" fill="none"/>`;
  s += `<rect x="${x0 - 8}" y="${top + 48}" width="${w + 16}" height="26"/><path d="M${x0 - 8} ${top + 60}H${x1 + 8}" fill="none"/>`;
  for (let k = 0; k < 4; k++) { const X = x0 + 26 + k * (w - 52) / 3; s += `<rect x="${f1(X - 19)}" y="${top + 74}" width="38" height="10"/><rect x="${f1(X - 14)}" y="${top + 84}" width="28" height="${196 - 84 - 10}"/><path d="M${f1(X - 6)} ${top + 88}V${top + 182}M${f1(X)} ${top + 88}V${top + 182}M${f1(X + 6)} ${top + 88}V${top + 182}" fill="none" stroke-opacity=".35"/><rect x="${f1(X - 19)}" y="${top + 186}" width="38" height="10"/>`; }
  [0, 1, 2].forEach(i => { s += `<rect x="${x0 - 14 - i * 10}" y="${top + 196 + i * 9}" width="${w + 28 + i * 20}" height="9"/>`; });
  return `<div class="paper"></div>` + S(`<g fill="#ffe7d6" fill-opacity=".07" stroke="#ffe7d6" stroke-opacity=".62" stroke-width="1.6" stroke-linejoin="round">${s}</g>`);
};

export default D;
