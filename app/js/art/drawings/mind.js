// mind drawings, copied from the approved gallery (docs/superpowers/specs/reference/drawings-gallery.html).
// Each takes the card's art data x = {c, fam, p, big, topic, dark} and a random source r, and returns its background.
import { uid, S, lt, f1 } from '../core.js';

const D = {};
D.soft = (c, r) => ['#ff7aa2', '#7b2fd6', '#ff9b5e', '#4a0d3b'].map(b => { const s = 300 + r() * 260; return `<div class="blob" style="--b:${b};--d:${(16 + r() * 12).toFixed(1)}s;--dx:${(r() * 140 - 70) | 0}px;--dy:${(r() * 160 - 80) | 0}px;width:${s | 0}px;height:${s | 0}px;left:${(r() * 300 - 150) | 0}px;top:${(r() * 520 - 40) | 0}px"></div>`; }).join('');
D.neurons = (c, r) => {
  const so = [[96, 170], [300, 230], [168, 360]], gid = uid(); let den = '', ax = '', sp = '', cells = '';
  const branch = (x, y, a, len, w, d) => { if (d > 3) return; const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; den += `<path d="M${f1(x)} ${f1(y)}Q${f1(x + Math.cos(a + .3) * len * .5)} ${f1(y + Math.sin(a + .3) * len * .5)} ${f1(x2)} ${f1(y2)}" stroke-width="${w.toFixed(1)}"/>`; branch(x2, y2, a - .45 - r() * .3, len * .68, w * .65, d + 1); branch(x2, y2, a + .45 + r() * .3, len * .68, w * .65, d + 1); };
  so.forEach(([x, y]) => { for (let k = 0; k < 5; k++) branch(x, y, k * 1.256 + r() * .6, 32 + r() * 14, 3, 1); cells += `<circle cx="${x}" cy="${y}" r="34" fill="url(#${gid})"/><circle cx="${x}" cy="${y}" r="11" fill="${lt(c.c, .5)}" stroke="#fff" stroke-width="2"/>`; });
  [[0, 1], [1, 2]].forEach(([i, j]) => { const [x0, y0] = so[i], [x1, y1] = so[j], aid = uid(); const d = `M${x0} ${y0} C ${x0 + 90} ${y0 - 50}, ${x1 - 100} ${y1 + 40}, ${x1} ${y1}`; ax += `<path id="${aid}" d="${d}" stroke-width="2.5"/>`; sp += `<circle class="spark" data-path="${aid}" data-o="${r().toFixed(3)}" r="4.5" fill="#fff" cx="${x0}" cy="${y0}"/>`; });
  return S(`<defs><radialGradient id="${gid}"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><g fill="none" stroke="#fff" stroke-opacity=".4" stroke-linecap="round">${den}${ax}</g>${cells}${sp}`);
};
D.bubbles = () => {
  const gid = uid();
  const B = (x, y, w, h, side, dur, inner) => { const tx = side < 0 ? x + 30 : x + w - 30; return `<g class="an" style="transform-box:fill-box;transform-origin:center;animation:float ${dur}s ease-in-out ${-dur / 2}s infinite alternate"><path d="M${tx - 11} ${y + h - 3}L${tx + side * 16} ${y + h + 18}L${tx + 11} ${y + h - 3}Z" fill="#fff" fill-opacity=".2"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${f1(h / 2.3)}" fill="url(#${gid})" stroke="#fff" stroke-opacity=".42"/>${inner}</g>`; };
  const bars = (x, y, ws) => ws.map((w, i) => `<rect x="${x}" y="${y + i * 16}" width="${w}" height="7" rx="3.5" fill="#fff" fill-opacity="${i ? .3 : .55}"/>`).join('');
  const dots = (x, y) => [0, 1, 2].map(i => `<circle class="an" cx="${x + i * 18}" cy="${y}" r="5" fill="#fff" style="animation:blink 1.2s ease-in-out ${(i * .2).toFixed(1)}s infinite"/>`).join('');
  return S(`<defs><linearGradient id="${gid}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset="1" stop-color="#fff" stop-opacity=".1"/></linearGradient></defs>${B(150, 116, 210, 88, -1, 5.5, bars(176, 140, [140, 96, 120]))}${B(40, 236, 170, 70, 1, 6.5, bars(64, 258, [110, 70]))}${B(226, 318, 122, 56, -1, 4.8, dots(268, 346))}`);
};
D.circles = () => {
  const cx = 262, cy = 236; let s = '';
  [[30, 5, 5], [66, 15, 3.6], [106, 50, 2.5], [152, 150, 1.7]].forEach(([R, n, dr], i) => {
    let dots = ''; for (let k = 0; k < n; k++) { const a = k / n * 6.283 + i; dots += `<circle cx="${f1(R * Math.cos(a))}" cy="${f1(R * Math.sin(a))}" r="${dr}"/>`; }
    s += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#fff" stroke-opacity=".14"/><g transform="translate(${cx} ${cy})"><g class="an" fill="#fff" fill-opacity="${(.92 - i * .15).toFixed(2)}" style="animation:spin ${60 + i * 40}s linear infinite${i % 2 ? ' reverse' : ''}">${dots}</g></g>`;
  });
  return S(`${s}<circle cx="${cx}" cy="${cy}" r="9" fill="#fff"/>`);
};
D.maze = (c, r) => {
  const W = 11, H = 9, cs = 26, x0 = 52, y0 = 84, K = (a, b) => a + ',' + b, seen = new Set([K(0, 0)]), open = new Set(), stack = [[0, 0]];
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [x + dx, y + dy]).filter(([a, b]) => a >= 0 && b >= 0 && a < W && b < H && !seen.has(K(a, b)));
    if (!nb.length) { stack.pop(); continue; }
    const [a, b] = nb[r() * nb.length | 0]; open.add(K(x, y) + '|' + K(a, b)); open.add(K(a, b) + '|' + K(x, y)); seen.add(K(a, b)); stack.push([a, b]);
  }
  const link = (a, b, c2, d) => open.has(K(a, b) + '|' + K(c2, d));
  let w = `M${x0} ${y0}H${x0 + W * cs}M${x0} ${y0 + cs}V${y0 + H * cs}H${x0 + W * cs}M${x0 + W * cs} ${y0}V${y0 + (H - 1) * cs}`;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (x < W - 1 && !link(x, y, x + 1, y)) w += `M${x0 + (x + 1) * cs} ${y0 + y * cs}v${cs}`;
    if (y < H - 1 && !link(x, y, x, y + 1)) w += `M${x0 + x * cs} ${y0 + (y + 1) * cs}h${cs}`;
  }
  const prev = new Map([[K(0, 0), null]]), q = [[0, 0]];
  while (q.length) { const [x, y] = q.shift(); if (x === W - 1 && y === H - 1) break; for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (a >= 0 && b >= 0 && a < W && b < H && !prev.has(K(a, b)) && link(x, y, a, b)) { prev.set(K(a, b), [x, y]); q.push([a, b]); } }
  const path = []; for (let p = [W - 1, H - 1]; p; p = prev.get(K(...p))) path.unshift(p);
  const pts = [[x0 - 16, y0 + cs / 2], ...path.map(([x, y]) => [x0 + x * cs + cs / 2, y0 + y * cs + cs / 2]), [x0 + W * cs + 16, y0 + (H - .5) * cs]];
  return S(`<path d="${w}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/><path class="an" d="M${pts.map(([a, b]) => `${f1(a)} ${f1(b)}`).join('L')}" pathLength="100" stroke-dasharray="100" fill="none" stroke="#ffd66b" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" style="animation:draw 7s ease-in-out -4.9s infinite"/>`);
};
D.illusion = () => {
  const L = 110, R = 300, a = 26, h = 17;
  const line = (y, s) => `<path d="M${L} ${y}H${R}M${L + s * a} ${y - h}L${L} ${y}L${L + s * a} ${y + h}M${R - s * a} ${y - h}L${R} ${y}L${R - s * a} ${y + h}"/>`;
  return S(`<g class="an" style="animation:blink 5s ease-in-out infinite" stroke="#fff" stroke-opacity=".5" stroke-width="1.5" stroke-dasharray="4 6"><path d="M${L} 100V320M${R} 100V320"/></g><g fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">${line(150, 1)}${line(270, -1)}</g>`);
};

export default D;
