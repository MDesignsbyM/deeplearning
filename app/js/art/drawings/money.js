// money drawings, copied from the approved gallery (docs/superpowers/specs/reference/drawings-gallery.html).
// Each takes the card's art data x = {c, fam, p, big, topic, dark} and a random source r, and returns its background.
import { uid, S, lt, dk, f1 } from '../core.js';

const D = {};
D.growth = (c, r) => {
  const id = uid();
  const walk = (base, amp) => { const ph = Array.from({ length: 10 }, () => r() * 6.283); let d = ''; for (let x = 0; x <= 780; x += 5) { let y = base; for (let k = 1; k <= 10; k++) y += amp / k ** .85 * Math.sin(6.283 * k * x / 390 + ph[k - 1]); d += (x ? 'L' : 'M') + x + ' ' + f1(y); } return d; };
  const grid = Array.from({ length: 20 }, (_, i) => `<path d="M0 ${42 * i + 21}H390" stroke="#fff" stroke-opacity=".07"/>`).join('');
  const Y = t => 380 - 180 * (2 ** t - 1) / 15;
  let curve = ''; for (let x = 170; x <= 366; x += 3) curve += (x > 170 ? 'L' : 'M') + x + ' ' + f1(Y(4 * (x - 170) / 196));
  const dots = [0, 1, 2, 3, 4].map(n => { const x = 170 + 49 * n, y = Y(n); return `<circle cx="${x}" cy="${f1(y)}" r="4.5" fill="#fff"/>${n ? `<text x="${x - 8}" y="${f1(y - 14)}" fill="#fff" fill-opacity=".75" font-size="13" font-weight="600" font-family="-apple-system,Inter,sans-serif">×${2 ** n}</text>` : ''}`; }).join('');
  return S(`<defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>${grid}<g class="tk"><path d="${walk(250, 24)}" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.5"/><path d="${walk(330, 18)}" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="1.5"/></g><path d="${curve}L366 400L170 400Z" fill="url(#${id})"/><path d="${curve}" fill="none" stroke="#fff" stroke-width="2.5"/>${dots}`);
};
D.fork = (c) => {
  const s = 'M60 320 C 100 290, 140 250, 180 220', ends = [[346, 70, 'C 230 160, 280 100, 346 70'], [376, 180, 'C 250 200, 310 180, 376 180'], [256, 40, 'C 190 150, 220 80, 256 40'], [382, 280, 'C 260 240, 320 270, 382 280']];
  const st = [['#fff', 1, 3, ''], ['#fff', .58, 2.5, '10 8'], ['#fff', .24, 2, '2 8'], ['#fff', .24, 2, '2 8']];
  let p = '', dots = '';
  ends.forEach(([x, y, d], i) => { const [col, o, w, da] = st[i]; p += `<path d="M180 220 ${d}" stroke="${col}" stroke-opacity="${o}" stroke-width="${w}"${da ? ` stroke-dasharray="${da}"` : ''}/>`; dots += `<circle cx="${x}" cy="${y}" r="${[7, 6, 4, 4][i]}" fill="#fff" fill-opacity="${[1, .6, .3, .3][i]}"/>`; });
  return S(`<g fill="none" stroke-linecap="round"><path d="${s}" stroke="#fff" stroke-width="3"/>${p}<path class="an" d="${s} ${ends[0][2]}" stroke="#ffd66b" stroke-width="5" stroke-dasharray="14 196" style="animation:flow 4s linear infinite"/></g><circle cx="60" cy="320" r="6" fill="#fff"/><circle cx="180" cy="220" r="5" fill="#fff"/>${dots}`);
};
D.candles = (c, r) => {
  let p = 0; const P = [];
  for (let i = 0; i < 20; i++) { const o = p, cl = p + (r() - .45) * 18; P.push([o, cl, Math.max(o, cl) + r() * 8, Math.min(o, cl) - r() * 8]); p = cl; }
  const all = P.flat(), mn = Math.min(...all), mx = Math.max(...all), Y = v => 380 - (v - mn) / (mx - mn) * 250;
  let g = '', ma = '';
  P.forEach(([o, cl, hi, lo], i) => { const x = 30 + i * 17.5, up = cl >= o; g += `<line x1="${x}" x2="${x}" y1="${f1(Y(hi))}" y2="${f1(Y(lo))}" stroke="#fff" stroke-opacity=".5"/><rect x="${x - 4.5}" y="${f1(Y(Math.max(o, cl)))}" width="9" height="${f1(Math.max(2, Math.abs(Y(o) - Y(cl))))}" rx="1.5" fill="${up ? '#fff' : c.c}" fill-opacity="${up ? .8 : 1}" stroke="#fff" stroke-opacity="${up ? 0 : .75}"/>`; const avg = P.slice(Math.max(0, i - 3), i + 1).reduce((s, q) => s + q[1], 0) / Math.min(i + 1, 4); ma += (i ? 'L' : 'M') + x + ' ' + f1(Y(avg)); });
  let grid = ''; for (let j = 0; j < 7; j++) grid += `M0 ${130 + j * 42}H390`;
  return S(`<path d="${grid}" stroke="#fff" stroke-opacity=".07"/><path d="${ma}" fill="none" stroke="#ffd66b" stroke-opacity=".7" stroke-width="2"/>${g}`);
};
D.stacks = (c, r) => {
  const id = uid(), sh = uid();
  const coin = (x, y) => `<path d="M${x - 30} ${y} v8 a30 9 0 0 0 60 0 v-8" fill="url(#${id})"/><ellipse cx="${x}" cy="${y}" rx="30" ry="9" fill="#eef1f6" stroke="#b9c2d3"/>`;
  const stack = (x, n) => { let s = `<ellipse cx="${x}" cy="374" rx="44" ry="10" fill="url(#${sh})"/>`; for (let i = 0; i < n; i++) s += coin(x, 358 - i * 9); return s; };
  return S(`<defs><linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="#8d98ad"/><stop offset=".45" stop-color="#e6eaf1"/><stop offset="1" stop-color="#7c879c"/></linearGradient><radialGradient id="${sh}"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>${stack(196, 10)}${stack(266, 6)}${stack(336, 4)}<g class="an" style="transform-box:fill-box;transform-origin:center;animation:float 3.6s ease-in-out infinite alternate"><g transform="rotate(-18 300 190)">${coin(300, 186)}</g></g>`);
};
D.pie = c => {
  const cx = 246, cy = 196, R = 106, ri = 50, k = .6, sh = uid(), parts = [.33, .17, .13, .12, .11, .14], ops = [.92, .55, .42, .34, .27, .2];
  const ring = (a0, a1, dx, dy) => { const p = (a, rr) => `${f1(cx + dx + rr * Math.cos(a))} ${f1(cy + dy + rr * k * Math.sin(a))}`, big = a1 - a0 > Math.PI ? 1 : 0; return `M${p(a0, R)}A${R} ${R * k} 0 ${big} 1 ${p(a1, R)}L${p(a1, ri)}A${ri} ${ri * k} 0 ${big} 0 ${p(a0, ri)}Z`; };
  let a = -.3 - parts[0] * Math.PI, side = '', top = '';
  parts.forEach((q, i) => {
    const a1 = a + q * 6.2832 - .02, mid = (a + a1) / 2, ox = i ? 0 : 16 * Math.cos(mid), oy = i ? 0 : 16 * k * Math.sin(mid), col = lt(c.c, ops[i]);
    for (let d = 20; d > 0; d -= 2) side += `<path d="${ring(a, a1, ox, oy + d)}" fill="${dk(col, .28)}"/>`;
    top += `<path d="${ring(a, a1, ox, oy)}" fill="${col}"/>`;
    a = a1 + .02;
  });
  return S(`<defs><radialGradient id="${sh}"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs><ellipse cx="${cx}" cy="${cy + R * k + 34}" rx="${R * 1.05}" ry="22" fill="url(#${sh})"/>${side}${top}`);
};
D.exchange = () => {
  const g = uid(), e = uid(), top = 'M150 114 C 190 44, 290 54, 318 142', bot = 'M320 274 C 280 344, 180 334, 152 246';
  const coin = (X, Y, sym) => `<circle cx="${X + 7}" cy="${Y + 8}" r="54" fill="#5f6a7e"/><circle cx="${X}" cy="${Y}" r="54" fill="url(#${g})"/><circle cx="${X}" cy="${Y}" r="43" fill="none" stroke="#8d98ad" stroke-width="2"/><text x="${X}" y="${Y + 18}" text-anchor="middle" font-family="-apple-system,Inter,sans-serif" font-size="52" font-weight="800" fill="#5d6779">${sym}</text>`;
  return S(`<defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#d6dbe4"/><stop offset="1" stop-color="#9aa4b6"/></linearGradient><marker id="${e}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#fff"/></marker></defs><g fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="3" stroke-linecap="round"><path d="${top}" marker-end="url(#${e})"/><path d="${bot}" marker-end="url(#${e})"/></g><g fill="none" stroke="#ffd66b" stroke-width="5" stroke-linecap="round" stroke-dasharray="10 200"><path class="an" d="${top}" style="animation:flow 3s linear infinite"/><path class="an" d="${bot}" style="animation:flow 3s linear -1.5s infinite"/></g>${coin(138, 180, '$')}${coin(306, 210, '€')}`);
};

export default D;
