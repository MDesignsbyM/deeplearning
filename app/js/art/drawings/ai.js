// ai drawings, copied from the approved gallery (docs/superpowers/specs/reference/drawings-gallery.html).
// Each takes the card's art data x = {c, fam, p, big, topic, dark} and a random source r, and returns its background.
import { S, lt, f1 } from '../core.js';

const D = {};
D.digits = (c, r) => {
  let t = '';
  for (let y = 0; y < 37; y++) for (let x = 0; x < 13; x++) t += `<text class="dg${r() < .09 ? ' hi' : ''}" x="${14 + x * 30}" y="${-96 + y * 27.5}">${r() * 10 | 0}</text>`;
  return S(t) + '<div class="sweep"></div>';
};
D.network = (c, r) => {
  const L = [[56, 4], [148, 6], [240, 6], [332, 3]].map(([x, n]) => Array.from({ length: n }, (_, i) => [x, 130 + (i + .5) * 300 / n]));
  let e = '', p = ''; const E = [];
  for (let l = 0; l < 3; l++) for (const a of L[l]) for (const b of L[l + 1]) if (r() < .72) { e += `M${a[0]} ${f1(a[1])}L${b[0]} ${f1(b[1])}`; E.push([a, b]); }
  for (let i = 0; i < 10; i++) { const [a, b] = E[r() * E.length | 0], o = r(); p += `<circle class="pulse" r="3.5" fill="#8fe3c0" data-x1="${a[0]}" data-y1="${f1(a[1])}" data-x2="${b[0]}" data-y2="${f1(b[1])}" data-o="${o.toFixed(3)}" cx="${f1(a[0] + (b[0] - a[0]) * o)}" cy="${f1(a[1] + (b[1] - a[1]) * o)}" opacity="${Math.sin(o * Math.PI).toFixed(2)}"/>`; }
  const n = L.flat().map(([x, y]) => `<circle cx="${x}" cy="${f1(y)}" r="7.5" fill="${c.c}" stroke="#fff" stroke-opacity=".7" stroke-width="1.5"/><circle cx="${x}" cy="${f1(y)}" r="2.6" fill="#fff" fill-opacity=".85"/>`).join('');
  return S(`<path d="${e}" stroke="#fff" stroke-opacity=".14" fill="none"/>${p}${n}`);
};
D.signal = (c, r) => {
  const w = (base, amp, kmax) => { const ph = Array.from({ length: kmax }, () => r() * 6.283); let d = ''; for (let x = 0; x <= 780; x += 3) { let y = base; for (let k = 1; k <= kmax; k++) y += amp / k * Math.sin(6.283 * k * 2 * x / 390 + ph[k - 1]); d += (x ? 'L' : 'M') + x + ' ' + f1(y); } return d; };
  let grid = ''; for (let i = 0; i <= 10; i++) grid += `M${i * 39} 100V420`; for (let j = 0; j <= 8; j++) grid += `M0 ${100 + j * 40}H390`;
  return S(`<path d="${grid}" stroke="#fff" stroke-opacity=".06"/><g class="tk"><path d="${w(190, 20, 8)}" stroke="#fff" stroke-opacity=".25" stroke-width="1.5" fill="none"/><path d="${w(260, 34, 12)}" stroke="#8fe3c0" stroke-opacity=".9" stroke-width="2.2" fill="none"/><path d="${w(340, 15, 6)}" stroke="#fff" stroke-opacity=".18" stroke-width="1.5" fill="none"/></g>`);
};
D.circuit = (c, r) => {
  const cx = 250, cy = 250, h = 50; let tr = '', fl = '', vias = '';
  for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) for (let i = 0; i < 5; i++) {
    const o = -36 + i * 18;
    let x = cx + dx * h + (dy ? o : 0), y = cy + dy * h + (dx ? o : 0);
    const L1 = 12 + r() * 36, dg = (r() < .5 ? -1 : 1) * (10 + r() * 28), L2 = dy > 0 ? 16 + r() * 40 : 40 + r() * 120;
    let d = `M${x} ${y}`; x += dx * L1; y += dy * L1; d += `L${f1(x)} ${f1(y)}`;
    x += dx * Math.abs(dg) + (dy ? dg : 0); y += dy * Math.abs(dg) + (dx ? dg : 0); d += `L${f1(x)} ${f1(y)}`;
    x += dx * L2; y += dy * L2; d += `L${f1(x)} ${f1(y)}`;
    tr += `<path d="${d}"/>`;
    fl += `<path class="an" d="${d}" style="animation:flow ${(2.5 + r() * 3).toFixed(1)}s linear ${(-r() * 5).toFixed(1)}s infinite"/>`;
    vias += `<circle cx="${f1(x)}" cy="${f1(y)}" r="4" fill="${c.c}" stroke="#fff" stroke-opacity=".5" stroke-width="1.5"/>`;
  }
  return S(`<g fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.6">${tr}</g><g fill="none" stroke="#8fe3c0" stroke-width="2.4" stroke-dasharray="8 202" stroke-linecap="round">${fl}</g>${vias}<rect x="${cx - h}" y="${cy - h}" width="${2 * h}" height="${2 * h}" rx="12" fill="${lt(c.c, .08)}" stroke="#fff" stroke-opacity=".55" stroke-width="1.5"/><rect x="${cx - h + 16}" y="${cy - h + 16}" width="${2 * h - 32}" height="${2 * h - 32}" rx="6" fill="#fff" fill-opacity=".08"/>`);
};
D.tokens = (c, r) => {
  const words = ['Chat', 'bots', 'read', 'text', 'in', 'small', 'pieces', 'called', 'tok', 'ens', '.'], glue = new Set([1, 9, 10]);
  let X = 26, Y = 104, s = '';
  words.forEach((w, i) => {
    const wd = w.length * 9.3 + 20, gap = glue.has(i) ? 3 : 12;
    if (i && X + gap + wd > 364) { X = 26; Y += 66; } else if (i) X += gap;
    s += `<g class="tok"><rect x="${f1(X)}" y="${Y}" width="${f1(wd)}" height="36" rx="10" fill="#fff" fill-opacity="${i % 2 ? .1 : .18}" stroke="#fff" stroke-opacity=".32"/><text class="w" x="${f1(X + wd / 2)}" y="${Y + 24}" text-anchor="middle" font-family="ui-monospace,'SF Mono','JetBrains Mono',monospace" font-size="16" font-weight="600" fill="#e6edf3">${w}</text><text x="${f1(X + wd / 2)}" y="${Y + 54}" text-anchor="middle" font-family="ui-monospace,'SF Mono','JetBrains Mono',monospace" font-size="10" fill="#8fe3c0" fill-opacity=".7">${1000 + (r() * 48000 | 0)}</text></g>`;
    X += wd;
  });
  return S(s);
};
D.pixels = (c, r) => {
  const cs = 15, x0 = 30, y0 = 82, nx = 22, ny = 17, sx = 262 + r() * 26, sy = 158 + r() * 16; let s = '';
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const X = x0 + i * cs + cs / 2, Y = y0 + j * cs + cs / 2, sun = Math.max(0, 1 - Math.hypot(X - sx, Y - sy) / 46);
    const hill = Y > 272 - 34 * Math.sin(X / 52) ? .45 + .15 * Math.sin(X / 17 + Y / 11) : 0, v = Math.min(.95, .07 + .1 * (1 - j / ny) + sun * 1.2 + hill);
    s += `<rect x="${x0 + i * cs}" y="${y0 + j * cs}" width="13.5" height="13.5" rx="2" fill-opacity="${v.toFixed(2)}"/>`;
  }
  const bx = sx - 56, by = sy - 56, MONO = "ui-monospace,'SF Mono','JetBrains Mono',monospace";
  return S(`<g fill="#8fe3c0">${s}</g><rect x="${f1(bx)}" y="${f1(by)}" width="112" height="112" rx="6" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="10 6"/><rect x="${f1(bx)}" y="${f1(by - 27)}" width="86" height="22" rx="6" fill="#fff"/><text x="${f1(bx + 9)}" y="${f1(by - 11)}" font-family="${MONO}" font-size="13" font-weight="700" fill="#0d1117">sun 97%</text><rect class="an" x="${x0}" y="${y0}" width="${nx * cs}" height="3" fill="#fff" fill-opacity=".55" style="animation:scan 4s linear infinite"/>`);
};

export default D;
