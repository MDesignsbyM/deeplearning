// society drawings, copied from the approved gallery (docs/superpowers/specs/reference/drawings-gallery.html).
// Each takes the card's art data x = {c, fam, p, big, topic, dark} and a random source r, and returns its background.
import { uid, S, lt, dk, f1, iso, poly } from '../core.js';

const D = {};
D.crowd = (c, r) => {
  let s = '';
  for (let j = 0; j < 7; j++) for (let i = 0; i < 12; i++) { const X = 30 + i * 30 + (j % 2) * 15, Y = 102 + j * 32; if (X > 372) continue; s += `<g class="pp${r() < .14 ? ' on' : ''}" transform="translate(${X} ${Y})"><circle cy="-8" r="6"/><path d="M-11 13Q-11 0 0 0Q11 0 11 13Z"/></g>`; }
  return S(`<g fill="#fff">${s}</g>`);
};
D.ballot = c => {
  const cl = uid();
  return S(`<defs><clipPath id="${cl}"><rect x="0" y="-118" width="390" height="306"/></clipPath></defs><path d="M140 200H290L320 176H170Z" fill="${lt(c.c, .45)}" stroke="#fff" stroke-opacity=".4"/><path d="M290 200L320 176V286L290 310Z" fill="${dk(c.c, .12)}" stroke="#fff" stroke-opacity=".3"/><rect x="140" y="200" width="150" height="110" fill="${lt(c.c, .22)}" stroke="#fff" stroke-opacity=".4"/><circle cx="215" cy="256" r="22" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2"/><path d="M205 256l7 7 13-14" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M196 188H268" stroke="${dk(c.c, .45)}" stroke-width="7" stroke-linecap="round"/><g clip-path="url(#${cl})"><g class="an" style="animation:vote 4s ease-in-out -1.3s infinite"><g transform="rotate(-6 232 120)"><rect x="196" y="70" width="72" height="96" rx="4" fill="#fff"/><path d="M208 90H254M208 104H246M208 136H240M208 150H250" stroke="#b9bfd0" stroke-width="3" stroke-linecap="round"/><rect x="208" y="114" width="12" height="12" rx="2" fill="none" stroke="${c.c}" stroke-width="2"/><path d="M210 120l4 4 8-9" fill="none" stroke="${c.c}" stroke-width="2.5" stroke-linecap="round"/></g></g></g>`);
};
D.city = (c, r) => {
  const N = 5, at = iso(222, 196, 28); let s = '';
  for (let k = 0; k <= 2 * (N - 1); k++) for (let i = 0; i < N; i++) {
    const j = k - i; if (j < 0 || j >= N) continue;
    const h = 24 + r() * 60 + (4 - Math.abs(i - 2) - Math.abs(j - 2)) * 14, g = .14;
    const p00 = at(i + g, j + g), p10 = at(i + 1 - g, j + g), p11 = at(i + 1 - g, j + 1 - g), p01 = at(i + g, j + 1 - g), up = ([a, b]) => [a, b - h];
    let win = '';
    for (let f = 12; f < h - 6; f += 13) for (const t of [.3, .7]) { const L = [p01[0] + (p11[0] - p01[0]) * t, p01[1] + (p11[1] - p01[1]) * t - f], Rr = [p10[0] + (p11[0] - p10[0]) * t, p10[1] + (p11[1] - p10[1]) * t - f]; win += `<circle class="win${r() < .35 ? ' on' : ''}" cx="${f1(L[0])}" cy="${f1(L[1])}" r="1.9"/><circle class="win${r() < .25 ? ' on' : ''}" cx="${f1(Rr[0])}" cy="${f1(Rr[1])}" r="1.9"/>`; }
    s += `<path d="${poly([p01, p11, up(p11), up(p01)])}" fill="${lt(c.c, .14)}"/><path d="${poly([p10, p11, up(p11), up(p10)])}" fill="${dk(c.c, .28)}"/><path d="${poly([up(p00), up(p10), up(p11), up(p01)])}" fill="${lt(c.c, .46)}"/><g fill="#ffe9a8">${win}</g>`;
  }
  return S(`<g stroke="#fff" stroke-opacity=".22" stroke-width=".8" stroke-linejoin="round">${s}</g>`);
};

export default D;
