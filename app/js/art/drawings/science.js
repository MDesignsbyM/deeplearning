// science drawings, copied from the approved gallery (docs/superpowers/specs/reference/drawings-gallery.html).
// Each takes the card's art data x = {c, fam, p, big, topic, dark} and a random source r, and returns its background.
import { uid, S, lt, dk, f1 } from '../core.js';

const D = {};
D.orbits = (c, r) => {
  const id = uid(), cx = 282, cy = 240;
  const orbits = [74, 132, 196].map((rx, i) => { const a = r() * 6.28; return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${f1(rx * .36)}" fill="none" stroke="#fff" stroke-opacity=".28"/><circle class="bd" data-rx="${rx}" data-s="${[.00062, .00034, .0002][i]}" data-a="${a.toFixed(2)}" r="${[4, 5.5, 3.5][i]}" fill="#fff" cx="${f1(cx + rx * Math.cos(a))}" cy="${f1(cy + rx * .36 * Math.sin(a))}"/>`; }).join('');
  return S(`<defs><pattern id="${id}" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="13" cy="13" r="1.3" fill="#fff" fill-opacity=".24"/></pattern><radialGradient id="${id}g"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".25" stop-color="#cfd6ff" stop-opacity=".5"/><stop offset="1" stop-color="#cfd6ff" stop-opacity="0"/></radialGradient></defs><rect y="-118" width="390" height="1080" fill="url(#${id})"/><circle cx="${cx}" cy="${cy}" r="46" fill="url(#${id}g)"/><g transform="rotate(-20 ${cx} ${cy})">${orbits}</g>`);
};
export const helixAt = phi => { let a = '', b = ''; for (let x = 0; x <= 390; x += 5) { const s = Math.sin(.042 * x + phi); a += (x ? 'L' : 'M') + x + ' ' + f1(250 - 60 * s); b += (x ? 'L' : 'M') + x + ' ' + f1(250 + 60 * s); } return [a, b]; };
D.helix = (c, r) => {
  const phi = r() * 6.28, [a, b] = helixAt(phi); let rg = '';
  for (let x = 8; x <= 384; x += 13) { const s = Math.sin(.042 * x + phi), z = Math.cos(.042 * x + phi); rg += `<line class="rung" data-x="${x}" x1="${x}" x2="${x}" y1="${f1(250 - 60 * s)}" y2="${f1(250 + 60 * s)}" stroke-opacity="${(.16 + .32 * Math.abs(z)).toFixed(2)}"/>`; }
  return S(`<g class="hx" data-phi="${phi.toFixed(3)}" transform="rotate(-24 195 250)"><g stroke="#fff" stroke-width="2.5" stroke-linecap="round">${rg}</g><path class="s1" d="${a}" fill="none" stroke="#fff" stroke-opacity=".88" stroke-width="3.5" stroke-linecap="round"/><path class="s2" d="${b}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3.5" stroke-linecap="round"/></g>`);
};
export const wavesAt = t => { let a = '', b = '', e = ''; for (let x = 0; x <= 226; x += 3) { const y = 200 + 54 * Math.sin(.09 * x - t) * Math.min(1, x / 70); a += (x ? 'L' : 'M') + x + ' ' + f1(y); e += (x ? 'L' : 'M') + x + ' ' + f1(200 + 30 * Math.sin(.09 * x - t + 1.3) * Math.min(1, x / 70)); } for (let x = 240; x <= 390; x += 3) b += (x > 240 ? 'L' : 'M') + x + ' ' + f1(200 + 15 * Math.sin(.09 * x - t)); return [a, b, e]; };
D.waves = () => {
  const [a, b, e] = wavesAt(0);
  return S(`<path d="M0 200H390" stroke="#fff" stroke-opacity=".12" stroke-dasharray="3 6"/><rect x="226" y="96" width="14" height="208" rx="3" fill="#fff" fill-opacity=".22" stroke="#fff" stroke-opacity=".45"/><path class="w3" d="${e}" fill="none" stroke="#fff" stroke-width="2" stroke-opacity=".25"/><path class="w1" d="${a}" fill="none" stroke="#fff" stroke-width="3" stroke-opacity=".92"/><path class="w2" d="${b}" fill="none" stroke="#fff" stroke-width="3" stroke-opacity=".92"/>`);
};
D.molecule = (c, r) => {
  const cx = 262, cy = 236, R = 70, id = uid(), hid = uid();
  const C = Array.from({ length: 6 }, (_, i) => { const a = (30 + 60 * i) * Math.PI / 180; return [cx + R * Math.cos(a), cy + R * Math.sin(a), a]; });
  let bonds = '', atoms = '';
  C.forEach(([x, y, a], i) => {
    const [x2, y2] = C[(i + 1) % 6];
    bonds += `<line x1="${f1(x)}" y1="${f1(y)}" x2="${f1(x2)}" y2="${f1(y2)}" stroke-width="5"/>`;
    if (i % 2 === 0) { const k = .78; bonds += `<line x1="${f1(cx + (x - cx) * k)}" y1="${f1(cy + (y - cy) * k)}" x2="${f1(cx + (x2 - cx) * k)}" y2="${f1(cy + (y2 - cy) * k)}" stroke-width="3.5"/>`; }
    const hx = cx + (R + 48) * Math.cos(a), hy = cy + (R + 48) * Math.sin(a);
    bonds += `<line x1="${f1(x)}" y1="${f1(y)}" x2="${f1(hx)}" y2="${f1(hy)}" stroke-width="3.5"/>`;
    atoms += `<circle cx="${f1(hx)}" cy="${f1(hy)}" r="10" fill="url(#${hid})"/>`;
  });
  C.forEach(([x, y]) => { atoms += `<circle cx="${f1(x)}" cy="${f1(y)}" r="17" fill="url(#${id})"/>`; });
  return S(`<defs><radialGradient id="${id}" cx=".35" cy=".32" r=".75"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="${lt(c.c, .5)}"/><stop offset="1" stop-color="${dk(c.c, .35)}"/></radialGradient><radialGradient id="${hid}" cx=".35" cy=".32" r=".75"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="${lt(c.c, .78)}"/><stop offset="1" stop-color="${lt(c.c, .2)}"/></radialGradient></defs><g class="an" style="transform-box:fill-box;transform-origin:center;animation:sway 10s ease-in-out infinite alternate"><g stroke="#fff" stroke-opacity=".6" stroke-linecap="round">${bonds}</g>${atoms}</g>`);
};
D.cells = (c, r) => {
  const id = uid(), gid = uid(), cx = 250, cy = 212, R = 126; let walls = '', nuc = '';
  for (let j = -1; j < 13; j++) for (let i = -1; i < 12; i++) {
    const X = cx - R - 10 + i * 24 + (j % 2 ? 12 : 0) + (r() - .5) * 4, Y = cy - R - 10 + j * 21 + (r() - .5) * 4;
    if (Math.hypot(X - cx, Y - cy) > R + 18) continue;
    let d = ''; for (let k = 0; k < 6; k++) { const a = (k * 60 + 30) * Math.PI / 180, q = 11 + r() * 1.6; d += (k ? 'L' : 'M') + f1(X + q * Math.cos(a)) + ' ' + f1(Y + q * Math.sin(a)); }
    walls += `<path d="${d}Z"/>`;
    if (r() < .4) nuc += `<circle cx="${f1(X + (r() - .5) * 4)}" cy="${f1(Y + (r() - .5) * 4)}" r="3.2"/>`;
  }
  return S(`<defs><clipPath id="${id}"><circle cx="${cx}" cy="${cy}" r="${R}"/></clipPath><radialGradient id="${gid}"><stop offset=".78" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient></defs><circle cx="${cx}" cy="${cy}" r="${R}" fill="#fff" fill-opacity=".08"/><g clip-path="url(#${id})"><g class="an" style="animation:float 7s ease-in-out infinite alternate"><g fill="#fff" fill-opacity=".1" stroke="#fff" stroke-opacity=".5" stroke-width="1.3" stroke-linejoin="round">${walls}</g><g fill="#fff" fill-opacity=".6">${nuc}</g></g></g><circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#${gid})"/><circle cx="${cx}" cy="${cy}" r="${R + 7}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="12"/><circle cx="${cx}" cy="${cy}" r="${R + 15}" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="2"/>`);
};
D.prism = () => {
  const g = uid(), cols = ['#ff5a5a', '#ff9f40', '#ffe14d', '#5ee08a', '#4fb3ff', '#7a7cff', '#c07bff'];
  const rays = cols.map((col, k) => `<path class="an" d="M240 ${f1(199 + k * 1.4)}L240 ${f1(200.4 + k * 1.4)}L392 ${136 + (k + 1) * 26}L392 ${136 + k * 26}Z" fill="${col}" style="animation:shimmer ${(2.4 + k * .3).toFixed(1)}s ease-in-out ${(-k * .4).toFixed(1)}s infinite alternate"/>`).join('');
  return S(`<defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset="1" stop-color="#fff" stop-opacity=".06"/></linearGradient></defs><path d="M0 268L162 203" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path class="an" d="M0 268L162 203" stroke="#fff" stroke-opacity=".9" stroke-width="9" stroke-dasharray="10 165" stroke-linecap="round" style="animation:flow 2.5s linear infinite"/>${rays}<path d="M162 203L240 200" stroke="#fff" stroke-opacity=".5" stroke-width="3"/><path d="M200 128L275 262H125Z" fill="url(#${g})" stroke="#fff" stroke-opacity=".75" stroke-width="2" stroke-linejoin="round"/><path d="M196 142L140 250" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/>`);
};

export default D;
