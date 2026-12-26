// health drawings, copied from the approved gallery (docs/superpowers/specs/reference/drawings-gallery.html).
// Each takes the card's art data x = {c, fam, p, big, topic, dark} and a random source r, and returns its background.
import { uid, S, f1 } from '../core.js';

const D = {};
D.pulse = () => {
  let grid = ''; for (let X = 0; X <= 390; X += 26) grid += `M${X} 100V360`; for (let Y = 100; Y <= 360; Y += 26) grid += `M0 ${Y}H390`;
  const beat = x0 => `L${x0} 230L${x0 + 8} 222L${x0 + 16} 230L${x0 + 26} 230L${x0 + 31} 240L${x0 + 37} 126L${x0 + 44} 264L${x0 + 50} 230L${x0 + 66} 230L${x0 + 78} 214L${x0 + 92} 230`;
  let d = 'M0 230'; for (let k = 0; k < 6; k++) d += beat(20 + k * 130); d += 'L780 230';
  return S(`<path d="${grid}" stroke="#fff" stroke-opacity=".08"/><g class="tk" fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${d}" stroke="#fff" stroke-opacity=".16" stroke-width="9"/><path d="${d}" stroke="#fff" stroke-width="2.6"/></g>`);
};
D.sleep = c => {
  const lv = { W: 116, R: 158, L: 204, D: 250 }, seq = [['W', 2], ['L', 3], ['D', 6], ['L', 3], ['R', 2], ['L', 4], ['D', 5], ['L', 3], ['R', 4], ['L', 5], ['D', 2], ['L', 3], ['R', 6], ['L', 6], ['R', 7], ['W', 1], ['L', 5], ['R', 8], ['W', 2]];
  const total = seq.reduce((s, [, n]) => s + n, 0), X = u => 76 + u * 296 / total; let u = 0, d = '', rem = '';
  seq.forEach(([st, n], i) => { const x0 = X(u), x1 = X(u + n), y = lv[st]; d += i ? `V${y}H${f1(x1)}` : `M${f1(x0)} ${y}H${f1(x1)}`; if (st === 'R') rem += `M${f1(x0)} ${y}H${f1(x1)}`; u += n; });
  const labels = Object.entries({ Awake: lv.W, Dream: lv.R, Light: lv.L, Deep: lv.D }).map(([t, y]) => `<text x="16" y="${y + 4}" font-family="-apple-system,Inter,sans-serif" font-size="11" font-weight="600" fill="#fff" fill-opacity=".55">${t}</text><path d="M70 ${y}H372" stroke="#fff" stroke-opacity=".1" stroke-dasharray="2 5"/>`).join('');
  const stars = [[40, 64], [120, 52], [210, 70], [260, 44], [180, 40]].map(([a, b], i) => `<circle class="an" cx="${a}" cy="${b}" r="1.8" fill="#fff" style="animation:blink ${(2 + i * .6).toFixed(1)}s ease-in-out ${(-i * .5).toFixed(1)}s infinite"/>`).join('');
  return S(`${stars}<circle cx="334" cy="66" r="22" fill="#fff" fill-opacity=".9"/><circle cx="346" cy="58" r="20" fill="${c.c}"/>${labels}<path d="${d}" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="${rem}" fill="none" stroke="#c9b6ff" stroke-width="7" stroke-linecap="round"/>`);
};
D.plate = () => {
  const cx = 236, cy = 214, R = 122, k = .6, sh = uid();
  const wedge = (a0, a1, col) => { const rr = R * .78, p = a => `${f1(rr * Math.cos(a))} ${f1(rr * Math.sin(a))}`; return `<path d="M0 0L${p(a0)}A${rr} ${rr} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${p(a1)}Z" fill="${col}"/>`; };
  const D2 = Math.PI / 180, parts = [[0, 108, '#7cc46a'], [108, 180, '#ef6b5e'], [180, 288, '#f0b84f'], [288, 360, '#a77ad9']];
  return S(`<defs><radialGradient id="${sh}"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs><ellipse cx="${cx}" cy="${cy + R * k + 14}" rx="${R}" ry="20" fill="url(#${sh})"/><ellipse cx="${cx}" cy="${cy + 8}" rx="${R}" ry="${R * k}" fill="#c9ced6"/><ellipse cx="${cx}" cy="${cy}" rx="${R}" ry="${R * k}" fill="#f4f6f8"/><ellipse cx="${cx}" cy="${cy + 3}" rx="${R * .84}" ry="${R * .84 * k}" fill="#e2e6eb"/><g transform="translate(${cx} ${cy + 3}) scale(1 ${k})" stroke="#e2e6eb" stroke-width="5">${parts.map(([a, b, col]) => wedge(a * D2, b * D2, col)).join('')}</g><g transform="translate(74 108)"><path d="M-24 0V44A24 9 0 0 0 24 44V0" fill="#9fc8f2"/><ellipse cy="0" rx="24" ry="9" fill="#d6e8fb"/><ellipse cy="0" rx="18" ry="6" fill="#fff" fill-opacity=".9"/></g>`);
};

export default D;
