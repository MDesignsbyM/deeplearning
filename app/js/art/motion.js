// Motion for the card on screen, copied from the approved gallery (docs/superpowers/specs/reference/drawings-gallery.html).
// Each frame function takes the card element and the time in ms.
import { f1 } from './core.js';
import { helixAt, wavesAt } from './drawings/science.js';
import { NECK } from './drawings/business.js';

export const setBalance = (el, deg) => { const g = el.querySelector('.bal'); if (!g) return; const px = +g.dataset.px, py = +g.dataset.py, L = +g.dataset.l, a = deg * Math.PI / 180; g.querySelector('.beam').setAttribute('transform', `rotate(${deg.toFixed(2)} ${px} ${py})`); g.querySelector('.panL').setAttribute('transform', `translate(${f1(px - L * Math.cos(a))} ${f1(py - L * Math.sin(a))})`); g.querySelector('.panR').setAttribute('transform', `translate(${f1(px + L * Math.cos(a))} ${f1(py + L * Math.sin(a))})`); };

export const A = {
  digits(el, t) {
    if (t - (el._t || 0) < 150) return; el._t = t;
    const ds = el._ds || (el._ds = el.querySelectorAll('.dg'));
    for (let i = 0; i < 5; i++) ds[Math.random() * ds.length | 0].textContent = Math.random() * 10 | 0;
    for (let i = 0; i < 2; i++) { ds[Math.random() * ds.length | 0].classList.add('hi'); const on = el.querySelectorAll('.dg.hi'); on[Math.random() * on.length | 0].classList.remove('hi'); }
  },
  network(el, t) {
    for (const p of el._p || (el._p = el.querySelectorAll('.pulse'))) { const s = (t * .00045 + +p.dataset.o) % 1; p.setAttribute('cx', f1(+p.dataset.x1 + (p.dataset.x2 - p.dataset.x1) * s)); p.setAttribute('cy', f1(+p.dataset.y1 + (p.dataset.y2 - p.dataset.y1) * s)); p.setAttribute('opacity', Math.sin(s * Math.PI).toFixed(2)); }
  },
  signal(el, t) { (el._g || (el._g = el.querySelector('.tk'))).setAttribute('transform', `translate(${f1(-(t * .03 % 390))} 0)`); },
  growth(el, t) { (el._g || (el._g = el.querySelector('.tk'))).setAttribute('transform', `translate(${f1(-(t * .012 % 390))} 0)`); },
  orbits(el, t) {
    for (const b of el._b || (el._b = el.querySelectorAll('.bd'))) { const a = +b.dataset.a + t * +b.dataset.s, rx = +b.dataset.rx; b.setAttribute('cx', f1(282 + rx * Math.cos(a))); b.setAttribute('cy', f1(240 + rx * .36 * Math.sin(a))); }
  },
  helix(el, t) {
    if (t - (el._t || 0) < 33) return; el._t = t;
    const g = el.querySelector('.hx'), phi = +g.dataset.phi + t * .0011, [a, b] = helixAt(phi);
    g.querySelector('.s1').setAttribute('d', a); g.querySelector('.s2').setAttribute('d', b);
    for (const l of g.querySelectorAll('.rung')) { const x = +l.dataset.x, s = Math.sin(.042 * x + phi), z = Math.cos(.042 * x + phi); l.setAttribute('y1', f1(250 - 60 * s)); l.setAttribute('y2', f1(250 + 60 * s)); l.setAttribute('stroke-opacity', (.16 + .32 * Math.abs(z)).toFixed(2)); }
  },
  waves(el, t) {
    if (t - (el._t || 0) < 33) return; el._t = t;
    const [a, b, e] = wavesAt(t * .004); el.querySelector('.w1').setAttribute('d', a); el.querySelector('.w2').setAttribute('d', b); el.querySelector('.w3').setAttribute('d', e);
  },
  neurons(el, t) {
    for (const s of el._s || (el._s = el.querySelectorAll('.spark'))) { const p = s._p || (s._p = el.querySelector('#' + s.dataset.path)); const L = p._L || (p._L = p.getTotalLength()); const pt = p.getPointAtLength(((t * .0004 + +s.dataset.o) % 1) * L); s.setAttribute('cx', f1(pt.x)); s.setAttribute('cy', f1(pt.y)); }
  },
  bottleneck(el, t) {
    if (t - (el._t || 0) < 33) return; el._t = t;
    for (const p of el._p || (el._p = el.querySelectorAll('.pt'))) { const o = (+p.dataset.o + t * .00006) % 1, x = NECK.inv[o * 200 | 0]; p.setAttribute('cx', x); p.setAttribute('cy', f1(240 + +p.dataset.v * NECK.w(x))); }
  },
  tokens(el, t) {
    if (t - (el._t || 0) < 420) return; el._t = t;
    const ts = el._ts || (el._ts = el.querySelectorAll('.tok')); el._i = ((el._i ?? -1) + 1) % (ts.length + 2);
    ts.forEach((g, i) => g.classList.toggle('on', i === el._i));
  },
  crowd(el, t) {
    if (t - (el._t || 0) < 450) return; el._t = t;
    const ps = el._ps || (el._ps = el.querySelectorAll('.pp'));
    for (let i = 0; i < 3; i++) ps[Math.random() * ps.length | 0].classList.toggle('on');
  },
  city(el, t) {
    if (t - (el._t || 0) < 600) return; el._t = t;
    const ws = el._ws || (el._ws = el.querySelectorAll('.win'));
    for (let i = 0; i < 3; i++) ws[Math.random() * ws.length | 0].classList.toggle('on');
  },
  notes(el, t) { (el._g || (el._g = el.querySelector('.tk'))).setAttribute('transform', `translate(${f1(-(t * .025 % 390))} 0)`); },
  pulse(el, t) { (el._g || (el._g = el.querySelector('.tk'))).setAttribute('transform', `translate(${f1(-(t * .09 % 390))} 0)`); },
  ribbon(el, t) { (el._g || (el._g = el.querySelector('.tk'))).setAttribute('transform', `translate(${f1(-(t * .02 % 390))} 0)`); },
  ocean(el, t) { for (const g of el._l || (el._l = el.querySelectorAll('.lay'))) g.setAttribute('transform', `translate(${f1(-(t * +g.dataset.v % 390))} 0)`); },
  dunes(el, t) { for (const g of el._l || (el._l = el.querySelectorAll('.lay'))) g.setAttribute('transform', `translate(${f1(-(t * +g.dataset.v % 390))} 0)`); },
  map(el, t) {
    const s = el._s || (el._s = el.querySelector('.ship')); const p = s._p || (s._p = el.querySelector('#' + s.dataset.path)); const L = p._L || (p._L = p.getTotalLength());
    const pt = p.getPointAtLength((t * .00006 % 1) * L); s.setAttribute('cx', f1(pt.x)); s.setAttribute('cy', f1(pt.y));
  },
  balance(el, t) { setBalance(el, -6 + 3 * Math.sin(t * .0009)); },
};
