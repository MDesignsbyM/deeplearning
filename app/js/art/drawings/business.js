// business drawings, copied from the approved gallery (docs/superpowers/specs/reference/drawings-gallery.html).
// Each takes the card's art data x = {c, fam, p, big, topic, dark} and a random source r, and returns its background.
import { esc, uid, S, lt, dk, f1 } from '../core.js';

const D = {};
D.letter = c => `<span class="giant">${esc([...c.big][0] ?? '')}</span>`;
D.flow = (c, r) => {
  const top = 110; let s = '';
  [44, 154, 264].forEach((x, i) => {
    s += `<rect x="${x}" y="${top}" width="56" height="7" rx="3.5" fill="#fff" fill-opacity=".55"/>`;
    if (i) s += `<path d="M${x - 12} ${top - 8}V${top + 230}" stroke="#fff" stroke-opacity=".12"/>`;
    for (let k = 0; k < [3, 1, 2][i]; k++) { const y = top + 22 + k * 44; s += `<rect x="${x}" y="${y}" width="86" height="34" rx="9" fill="#fff" fill-opacity=".13" stroke="#fff" stroke-opacity=".3"/><rect x="${x + 10}" y="${y + 10}" width="${30 + r() * 36 | 0}" height="5" rx="2.5" fill="#fff" fill-opacity=".45"/><rect x="${x + 10}" y="${y + 21}" width="${18 + r() * 22 | 0}" height="5" rx="2.5" fill="#fff" fill-opacity=".25"/>`; }
  });
  const y = top + 22 + 3 * 44;
  return S(`${s}<g class="an" style="animation:slide 8s ease-in-out infinite"><rect x="44" y="${y}" width="86" height="34" rx="9" fill="#fff" fill-opacity=".88"/><rect x="54" y="${y + 10}" width="52" height="5" rx="2.5" fill="${c.c}" fill-opacity=".7"/><rect x="54" y="${y + 21}" width="30" height="5" rx="2.5" fill="${c.c}" fill-opacity=".45"/></g>`);
};
export const NECK = (() => { const w = x => x < 230 ? 34 + 116 * Math.min(1, (230 - x) / 120) ** 1.5 : 34 + 56 * Math.min(1, (x - 230) / 100) ** 1.5; const cum = [0]; for (let x = 1; x <= 390; x++) cum.push(cum[x - 1] + w(x)); const inv = []; let x = 0; for (let j = 0; j <= 200; j++) { const g = cum[390] * j / 200; while (x < 390 && cum[x] < g) x++; inv.push(x); } return { w, inv }; })();
D.bottleneck = (c, r) => {
  const T = [], B = [];
  for (let x = 0; x <= 390; x += 5) { const h = NECK.w(x) / 2; T.push(`${x} ${f1(240 - h)}`); B.push(`${x} ${f1(240 + h)}`); }
  let p = ''; for (let i = 0; i < 80; i++) { const o = r(), v = r() * .84 - .42, x = NECK.inv[o * 200 | 0]; p += `<circle class="pt" data-o="${o.toFixed(3)}" data-v="${v.toFixed(3)}" cx="${x}" cy="${f1(240 + v * NECK.w(x))}" r="3"/>`; }
  return S(`<path d="M${T.join('L')}L${[...B].reverse().join('L')}Z" fill="#fff" fill-opacity=".07"/><path d="M${T.join('L')}M${B.join('L')}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2"/><g fill="#fff" fill-opacity=".85">${p}</g>`);
};
D.tree = () => {
  const N = (x, y, w, h, f) => `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${f1(h * .32)}" fill="#fff" fill-opacity="${f}" stroke="#fff" stroke-opacity=".45"/>`;
  const Y = [100, 200, 300], root = [234, Y[0]], L2 = [94, 234, 344].map(x => [x, Y[1]]), L3 = [56, 132, 198, 270, 344].map(x => [x, Y[2]]), par = [0, 0, 1, 1, 2];
  let d = `M234 ${Y[0] + 16}V${Y[0] + 50}M94 ${Y[0] + 50}H344`; L2.forEach(([x]) => { d += `M${x} ${Y[0] + 50}V${Y[1] - 14}`; });
  [0, 1, 2].forEach(i => { const xs = L3.filter((_, k) => par[k] === i).map(k => k[0]); d += `M${L2[i][0]} ${Y[1] + 14}V${Y[1] + 50}`; if (xs.length > 1) d += `M${Math.min(...xs)} ${Y[1] + 50}H${Math.max(...xs)}`; xs.forEach(x => { d += `M${x} ${Y[1] + 50}V${Y[2] - 12}`; }); });
  return S(`<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2"/>${N(...root, 72, 32, .75)}${L2.map(([x, y]) => N(x, y, 62, 28, .22)).join('')}${L3.map(([x, y]) => N(x, y, 40, 24, .12)).join('')}`);
};
D.balance = c => {
  const sid = uid(), px = 236, py = 160, L = 100;
  const pan = inner => `<path d="M0 0L-40 112M0 0L40 112" stroke="#fff" stroke-opacity=".5" stroke-width="1.5"/>${inner}<path d="M-48 112Q0 150 48 112Z" fill="#fff" fill-opacity=".3" stroke="#fff" stroke-opacity=".65" stroke-width="1.5"/>`;
  const cube = `<path d="M-19 78h34v34h-34z" fill="${lt(c.c, .45)}"/><path d="M-19 78l10-9h34l-10 9z" fill="${lt(c.c, .72)}"/><path d="M15 78l10-9v34l-10 9z" fill="${dk(c.c, .08)}"/>`;
  const sphere = `<circle cx="0" cy="92" r="19" fill="url(#${sid})"/>`;
  return S(`<defs><radialGradient id="${sid}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="${lt(c.c, .55)}"/><stop offset="1" stop-color="${dk(c.c, .3)}"/></radialGradient></defs><path d="M${px} ${py}V418" stroke="#fff" stroke-opacity=".55" stroke-width="6" stroke-linecap="round"/><path d="M${px - 52} 432h104l-16-16h-72z" fill="#fff" fill-opacity=".3"/><g class="bal" data-px="${px}" data-py="${py}" data-l="${L}"><g class="beam"><path d="M${px - L} ${py}H${px + L}" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g><g class="panL">${pan(cube)}</g><g class="panR">${pan(sphere)}</g></g><circle cx="${px}" cy="${py}" r="8" fill="#fff"/>`);
};
export const gearPath = (R, n) => { let d = ''; const ro = R + 6, rr = R - 6, p = 6.2832 / n; for (let i = 0; i < n; i++) { const a = i * p; for (const [rad, ang] of [[rr, a - p * .3], [ro, a - p * .17], [ro, a + p * .17], [rr, a + p * .3]]) d += (d ? 'L' : 'M') + f1(rad * Math.cos(ang)) + ' ' + f1(rad * Math.sin(ang)); } const hr = R * .3; return d + `ZM${f1(hr)} 0A${f1(hr)} ${f1(hr)} 0 1 0 ${f1(-hr)} 0A${f1(hr)} ${f1(hr)} 0 1 0 ${f1(hr)} 0Z`; };
D.gears = c => {
  const deg = Math.PI / 180, c1 = [200, 196], R1 = 72, n1 = 14, p1 = 360 / n1, th2 = -20, phi1 = th2 - p1 / 2, th3 = phi1 + 8.5 * p1;
  const at = (th, d) => [c1[0] + d * Math.cos(th * deg), c1[1] + d * Math.sin(th * deg)];
  const G2 = [...at(th2, 72 + 46), 46, 9, th2 + 180, true], G3 = [...at(th3, 72 + 36), 36, 7, th3 + 180, true], G1 = [...c1, R1, n1, phi1, false];
  const one = ([X, Y, R, n, ph, rev]) => `<g transform="translate(${f1(X)} ${f1(Y)}) rotate(${f1(ph)})"><g class="an" style="animation:spin ${(24 * n / n1).toFixed(2)}s linear infinite${rev ? ' reverse' : ''}"><path d="${gearPath(R, n)}" transform="translate(6 9)" fill="#000" fill-opacity=".16" fill-rule="evenodd"/><path d="${gearPath(R, n)}" fill="${lt(c.c, .28)}" fill-rule="evenodd" stroke="#fff" stroke-opacity=".6" stroke-width="1.5" stroke-linejoin="round"/><circle r="${f1(R * .44)}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.5"/></g></g>`;
  return S(one(G1) + one(G2) + one(G3));
};

export default D;
