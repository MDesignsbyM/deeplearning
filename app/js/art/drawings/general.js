// general drawings, copied from the approved gallery (docs/superpowers/specs/reference/drawings-gallery.html).
// Each takes the card's art data x = {c, fam, p, big, topic, dark} and a random source r, and returns its background.
import { uid, S, mix, lt, dk, f1, PT, metal, baseOf, floatStyle, iso, poly } from '../core.js';

const D = {};
D.orbs = (x, r) => {
  const P = PT(x), sh = uid(), glass = P.v === 'glass'; let defs = `<radialGradient id="${sh}"><stop offset="0" stop-color="#000" stop-opacity=".32"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>`, s = '';
  [[300, 180, 62], [146, 140, 34], [222, 318, 44], [80, 262, 22], [354, 318, 18]].forEach(([X, Y, R]) => {
    const id = uid(); defs += `<radialGradient id="${id}" cx=".34" cy=".3" r=".8"><stop offset="0" stop-color="${P.hi}"/><stop offset=".45" stop-color="${P.mid}"/><stop offset="1" stop-color="${P.lo}"/></radialGradient>`;
    s += `<ellipse cx="${X}" cy="${Y + R + 22}" rx="${f1(R * .85)}" ry="${f1(R * .18)}" fill="url(#${sh})"/><g class="an" style="${floatStyle(r)}"><circle cx="${X}" cy="${Y}" r="${R}" fill="url(#${id})"${glass ? ` fill-opacity="${P.op}" stroke="#fff" stroke-opacity=".6" stroke-width="1.2"` : ''}/><ellipse cx="${f1(X - R * .32)}" cy="${f1(Y - R * .4)}" rx="${f1(R * .28)}" ry="${f1(R * .15)}" fill="#fff" fill-opacity="${glass ? .8 : .55}" transform="rotate(-30 ${f1(X - R * .32)} ${f1(Y - R * .4)})"/></g>`;
  });
  return S(`<defs>${defs}</defs>${s}`);
};
D.coil = x => {
  const P = PT(x), id = uid(); let s = '';
  for (let i = 0; i < 7; i++) { const y = 140 + i * 34, rx = 96 - Math.abs(i - 3) * 8; s += `<ellipse cx="250" cy="${y}" rx="${rx}" ry="${f1(rx * .3)}" fill="none" stroke="url(#${id})" stroke-width="15"/>`; }
  return S(`<defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${P.hi}"/><stop offset=".5" stop-color="${P.mid}"/><stop offset="1" stop-color="${P.lo}"/></linearGradient></defs><g class="an" style="transform-box:fill-box;transform-origin:center;animation:float 5s ease-in-out infinite alternate" opacity="${P.op === 1 ? 1 : .75}">${s}</g>`);
};
D.folds = (x, r) => {
  const P = PT(x), b0 = baseOf(x), cols = 5, rows = 8, Q = [];
  for (let j = 0; j <= rows; j++) { const row = []; for (let i = 0; i <= cols; i++) row.push([-30 + i * 96 + (j % 2) * 40 + (r() - .5) * 40, -130 + j * 120 + (r() - .5) * 40]); Q.push(row); }
  let s = '';
  const tri = (a, b, d) => { const mx = (a[0] + b[0] + d[0]) / 3, my = (a[1] + b[1] + d[1]) / 3, t = .62 - mx / 390 * .3 - (my + 130) / 900 * .4 + (r() - .5) * .3; s += `<path d="M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}L${f1(d[0])} ${f1(d[1])}Z" fill="${t > .5 ? lt(b0, Math.min(.5, (t - .5) * 1.1)) : dk(b0, Math.min(.5, (.5 - t) * 1.1))}"/>`; };
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = Q[j][i], b = Q[j][i + 1], d = Q[j + 1][i], e = Q[j + 1][i + 1]; tri(a, b, d); tri(b, e, d); }
  return S(P.v === 'glass' ? `<g stroke="#fff" stroke-opacity=".22" stroke-width="1">${s}</g>` : s);
};
D.topo = (x, r) => {
  const P = PT(x), cx = 270, cy = 230, ph = [r() * 6.28, r() * 6.28, r() * 6.28], id = uid(); let s = '';
  const look = { tone: [.2, .6, 1.2], accent: [.55, .95, 1.6], chrome: [.6, 1, 1.8], glass: [.3, .55, 1.2] }[P.v], stroke = P.v === 'chrome' ? `url(#${id})` : P.line;
  for (let k = 18; k >= 1; k--) { let d = ''; for (let i = 0; i <= 120; i++) { const a = i / 120 * 6.2832, R = k * 15 * (1 + .16 * Math.sin(3 * a + ph[0] + k * .08) + .08 * Math.sin(5 * a + ph[1]) + .05 * Math.sin(2 * a + ph[2] + k * .2)); d += (i ? 'L' : 'M') + f1(cx + R * Math.cos(a)) + ' ' + f1(cy + R * .86 * Math.sin(a)); } s += `<path d="${d}Z" stroke-opacity="${k % 4 ? look[0] : look[1]}"/>`; }
  return S(`${P.v === 'chrome' ? `<defs>${metal(id)}</defs>` : ''}<g fill="${P.v === 'glass' ? '#fff' : 'none'}" fill-opacity=".06" stroke="${stroke}" stroke-width="${look[2]}">${s}</g>`);
};
D.halftone = (x, r) => {
  const P = PT(x), bx = 260 + r() * 40, by = 200 + r() * 40, id = uid(); let s = '';
  for (let y = 8, row = 0; y <= 560; y += 14, row++) for (let X = 8; X <= 396; X += 14) { const XX = X + (row % 2) * 7, v = Math.exp(-((XX - bx) ** 2 + (y - by) ** 2) / (2 * 140 ** 2)), R = 5.8 * v; if (R > .7) s += `<circle cx="${XX}" cy="${y}" r="${f1(R)}"/>`; }
  const g = { tone: `fill="#fff" fill-opacity=".5"`, accent: `fill="${P.line}" fill-opacity=".85"`, chrome: `fill="url(#${id})"`, glass: `fill="#fff" fill-opacity=".16" stroke="#fff" stroke-opacity=".7" stroke-width=".8"` }[P.v];
  return S(`${P.v === 'chrome' ? `<defs><radialGradient id="${id}" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#aeb6c2"/><stop offset="1" stop-color="#3c434e"/></radialGradient></defs>` : ''}<g ${g}>${s}</g>`);
};
D.moire = x => {
  const P = PT(x), id = uid(); let a = ''; for (let i = -50; i <= 50; i++) a += `M-450 ${i * 9}H450`;
  const g = { tone: `stroke="#fff" stroke-opacity=".22" stroke-width="1.2"`, accent: `stroke="${P.line}" stroke-opacity=".6" stroke-width="1.4"`, chrome: `stroke="url(#${id})" stroke-opacity=".75" stroke-width="1.6"`, glass: `stroke="#fff" stroke-opacity=".1" stroke-width="4"` }[P.v];
  return S(`${P.v === 'chrome' ? `<defs>${metal(id).replace('x1="0" y1="0" x2="390" y2="420"', 'x1="-250" y1="-250" x2="250" y2="250"')}</defs>` : ''}<g ${g} fill="none" transform="translate(250 250)"><path d="${a}" transform="rotate(-18)"/><path class="an" d="${a}" style="animation:osc 14s ease-in-out infinite alternate"/></g>`);
};
D.chrome = (x, r) => {
  const P = PT(x), id = uid(), sh = uid(), cx = 262, cy = 232, n = 9;
  const Q = Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832, R = 118 * (.82 + .3 * r()); return [cx + R * Math.cos(a), cy + R * .9 * Math.sin(a)]; });
  let d = `M${f1(Q[0][0])} ${f1(Q[0][1])}`;
  for (let i = 0; i < n; i++) { const p0 = Q[(i - 1 + n) % n], p1 = Q[i], p2 = Q[(i + 1) % n], p3 = Q[(i + 2) % n]; d += `C${f1(p1[0] + (p2[0] - p0[0]) / 6)} ${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)} ${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])} ${f1(p2[1])}`; }
  const tint = { tone: x.c, accent: P.tint, chrome: '#9aa3b2', glass: '#ffffff' }[P.v], w = { tone: 1, accent: 1.6, chrome: 0, glass: .6 }[P.v];
  const stops = [[0, '#ffffff'], [.18, mix('#c8ced8', tint, .15 * w)], [.38, mix('#4f5868', tint, .25 * w)], [.5, mix('#9aa3b2', tint, .1 * w)], [.62, '#f4f6f9'], [.8, mix('#6b7484', tint, .2 * w)], [1, mix('#d9dee6', tint, .1 * w)]].map(([o, col]) => `<stop offset="${o}" stop-color="${col}"/>`).join('');
  return S(`<defs><linearGradient id="${id}" x1="0" y1="0" x2=".45" y2="1">${stops}</linearGradient><radialGradient id="${sh}"><stop offset="0" stop-color="#000" stop-opacity=".4"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs><ellipse cx="${cx}" cy="${cy + 150}" rx="120" ry="20" fill="url(#${sh})"/><path d="${d}Z" fill="url(#${id})"${P.v === 'glass' ? ' fill-opacity=".5" stroke="#fff" stroke-opacity=".7" stroke-width="1.5"' : ''}/><ellipse cx="${cx - 52}" cy="${cy - 60}" rx="30" ry="14" fill="#fff" fill-opacity=".7" transform="rotate(-32 ${cx - 52} ${cy - 60})"/>`);
};
D.bands = (x, r) => {
  const P = PT(x), b0 = baseOf(x), cols = [lt(b0, .16), dk(b0, .2), lt(b0, .32), dk(b0, .08), lt(b0, .08)];
  if (P.v === 'accent') { cols[2] = mix(x.c, P.tint, .75); }
  if (P.v === 'chrome') { cols[2] = '#d5dbe3'; cols[4] = '#8a93a1'; }
  return S(`<g transform="rotate(-28 195 250)"${P.v === 'glass' ? ' stroke="#fff" stroke-opacity=".35"' : ''}>${[...cols, ...cols].map((col, i) => `<rect x="-300" y="${-240 + i * 74}" width="1000" height="${44 + r() * 20 | 0}" fill="${col}"/>`).join('')}</g>`);
};
D.glass = (x, r) => {
  const P = PT(x), id = uid(); let s = '';
  [[118, 70, 168, 206, -14], [214, 140, 148, 186, 10], [52, 216, 196, 118, -5], [250, 52, 108, 108, 18]].forEach(([X, Y, w, h, rot]) => {
    s += `<g transform="rotate(${rot} ${X + w / 2} ${Y + h / 2})"><g class="an" style="${floatStyle(r, 4, 3)}"><rect x="${X + 10}" y="${Y + 16}" width="${w}" height="${h}" rx="26" fill="#000" fill-opacity=".14"/><rect x="${X}" y="${Y}" width="${w}" height="${h}" rx="26" fill="url(#${id})" stroke="${P.hi}" stroke-opacity=".75" stroke-width="1.5"/><path d="M${X + 22} ${Y + 1.5}H${X + w - 22}" stroke="#fff" stroke-opacity=".8" stroke-width="2" stroke-linecap="round"/></g></g>`;
  });
  return S(`<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${P.hi}" stop-opacity=".55"/><stop offset=".55" stop-color="${P.mid}" stop-opacity=".3"/><stop offset="1" stop-color="${P.lo}" stop-opacity=".22"/></linearGradient></defs>${s}`);
};
D.ribbon = (x, r) => {
  const P = PT(x), ph = r() * 6.28; let s = '';
  const cy = X => 220 + 70 * Math.sin(6.2832 * 2 * X / 390 + ph), tw = X => Math.cos(6.2832 * 3 * X / 390);
  for (let X = 0; X < 780; X += 3) {
    const a = cy(X), b = cy(X + 3), w0 = 44 * tw(X), w1 = 44 * tw(X + 3), front = w0 + w1 >= 0, sh = Math.abs(tw(X + 1.5));
    const col = front ? mix(P.lo, P.hi, .25 + .75 * sh) : mix(P.lo, P.mid, .2 + .4 * sh);
    s += `<path d="M${X} ${f1(a - w0)}L${X + 3.6} ${f1(b - w1)}L${X + 3.6} ${f1(b + w1)}L${X} ${f1(a + w0)}Z" fill="${col}"/>`;
  }
  return S(`<g class="tk"${P.op < 1 ? ' opacity=".7"' : ''}>${s}</g>`);
};
D.cubes = (x, r) => {
  const P = PT(x), N = 6, at = iso(200, 112, 30); let s = '';
  const H = Array.from({ length: N }, (_, i) => Array.from({ length: N }, (_, j) => 18 * (1 + (r() * 3 | 0)) + (i + j < 4 ? 18 : 0)));
  for (let k = 0; k <= 2 * (N - 1); k++) for (let i = 0; i < N; i++) {
    const j = k - i; if (j < 0 || j >= N) continue; const h = H[i][j];
    const p00 = at(i, j), p10 = at(i + 1, j), p11 = at(i + 1, j + 1), p01 = at(i, j + 1), up = ([a, b]) => [a, b - h];
    s += `<path d="${poly([p01, p11, up(p11), up(p01)])}" fill="${P.mid}"/><path d="${poly([p10, p11, up(p11), up(p10)])}" fill="${P.lo}"/><path d="${poly([up(p00), up(p10), up(p11), up(p01)])}" fill="${P.hi}"/>`;
  }
  return S(`<g stroke="${P.hi}" stroke-opacity=".35" stroke-width=".8" stroke-linejoin="round"${P.op < 1 ? ` fill-opacity="${P.op + .15}"` : ''}>${s}</g>`);
};
D.dunes = (x, r) => {
  const P = PT(x), b0 = baseOf(x); let s = '';
  for (let k = 0; k < 6; k++) {
    const base = 110 + k * 52, amp = 30 - k * 2, p1 = r() * 6.28, p2 = r() * 6.28; let top = '';
    for (let X = 0; X <= 780; X += 6) top += (X ? 'L' : 'M') + X + ' ' + f1(base + amp * Math.sin(6.2832 * X / 390 + p1) + amp * .5 * Math.sin(6.2832 * 2 * X / 390 + p2));
    let col = mix(lt(b0, .2), dk(b0, .42), k / 5); if (P.v === 'accent') col = mix(col, P.mid, .55 * (1 - k / 5));
    s += `<g class="lay" data-v="${(.004 + k * .004).toFixed(3)}"><path d="${top}L780 1000L0 1000Z" fill="${col}"${P.op < 1 ? ' fill-opacity=".85"' : ''}/><path d="${top}" fill="none" stroke="${P.v === 'tone' ? '#ffffff' : P.line}" stroke-opacity="${P.v === 'tone' ? .18 : .85}" stroke-width="${P.v === 'accent' ? 2 : 1.5}"/></g>`;
  }
  return S(s);
};

export default D;
