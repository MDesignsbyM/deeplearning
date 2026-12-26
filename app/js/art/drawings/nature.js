// nature drawings, copied from the approved gallery (docs/superpowers/specs/reference/drawings-gallery.html).
// Each takes the card's art data x = {c, fam, p, big, topic, dark} and a random source r, and returns its background.
import { S, lt, dk, f1 } from '../core.js';

const D = {};
D.leaves = () => {
  const leaf = (X, Y, len, w, rot, dur) => {
    let v = ''; for (let k = 1; k <= 6; k++) { const t = k / 7, y = -len * t, wx = w * .78 * Math.sin(Math.PI * t); v += `M0 ${f1(y)}Q${f1(wx * .5)} ${f1(y - len * .05)} ${f1(wx)} ${f1(y - len * .12)}M0 ${f1(y)}Q${f1(-wx * .5)} ${f1(y - len * .05)} ${f1(-wx)} ${f1(y - len * .12)}`; }
    return `<g transform="translate(${X} ${Y}) rotate(${rot})"><g class="an" style="animation:lsway ${dur}s ease-in-out infinite alternate"><path d="M0 0C${w} ${-len * .3} ${w * .8} ${-len * .75} 0 ${-len}C${-w * .8} ${-len * .75} ${-w} ${-len * .3} 0 0Z" fill="#fff" fill-opacity=".15" stroke="#fff" stroke-opacity=".6" stroke-width="1.5"/><path d="M0 26V${-len * .96}" stroke="#fff" stroke-opacity=".6" stroke-width="2" fill="none"/><path d="${v}" stroke="#fff" stroke-opacity=".4" stroke-width="1.2" fill="none"/></g></g>`;
  };
  return S(leaf(150, 300, 190, 62, -30, 6) + leaf(272, 286, 206, 66, 20, 7.5) + leaf(214, 318, 132, 44, -4, 5.2));
};
D.ocean = (c, r) => {
  let s = '';
  [[150, 10], [188, 14], [230, 18], [276, 22], [326, 26]].forEach(([y, amp], i) => {
    const ph = r() * 6.28; let top = '';
    for (let X = 0; X <= 780; X += 6) top += (X ? 'L' : 'M') + X + ' ' + f1(y + amp * Math.sin(6.2832 * 2 * X / 390 + ph) + amp * .4 * Math.sin(6.2832 * 5 * X / 390 + ph * 2));
    const col = i < 2 ? lt(c.c, .34 - i * .14) : dk(c.c, (i - 2) * .17);
    s += `<g class="lay" data-v="${(.006 + i * .007).toFixed(3)}"><path d="${top}L780 1000L0 1000Z" fill="${col}"/><path d="${top}" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.5"/></g>`;
  });
  return S(`<circle cx="292" cy="96" r="30" fill="#fff" fill-opacity=".8"/><circle cx="292" cy="96" r="52" fill="#fff" fill-opacity=".12"/>${s}`);
};
D.mountains = (c, r) => {
  const ridge = (base, amp) => { const N = 64, h = new Array(N + 1).fill(0); h[0] = r(); h[N] = r(); for (let step = N; step > 1; step /= 2) for (let i = 0; i < N; i += step) { const m = i + step / 2; h[m] = (h[i] + h[i + step]) / 2 + (r() - .5) * step / N * 1.6; } return 'M0 1000' + h.map((v, i) => `L${f1(i * 390 / N)} ${f1(base - v * amp)}`).join('') + 'L390 1000Z'; };
  const layers = [[230, 120, lt(c.c, .36)], [262, 96, lt(c.c, .2)], [298, 74, lt(c.c, .06)], [334, 52, dk(c.c, .25)]];
  return S(`<circle cx="276" cy="118" r="38" fill="#fff" fill-opacity=".85"/><circle cx="276" cy="118" r="64" fill="#fff" fill-opacity=".1"/>${layers.map(([b, a, col]) => `<path d="${ridge(b, a)}" fill="${col}"/>`).join('')}`);
};

export default D;
