// culture drawings, copied from the approved gallery (docs/superpowers/specs/reference/drawings-gallery.html).
// Each takes the card's art data x = {c, fam, p, big, topic, dark} and a random source r, and returns its background.
import { uid, S, f1 } from '../core.js';

const D = {};
D.painted = (c, r) => {
  const id = uid(), cols = ['#ffd45c', '#e8892f', '#b5541c', '#6e7f3a', '#fbefc8', '#7a3d14'];
  const strokes = cols.map(col => { const y = 80 + r() * 460, w = 40 + r() * 60; return `<path d="M${f1(-40 + r() * 60)} ${f1(y)} C ${f1(100 + r() * 80)} ${f1(y - 120 + r() * 240)}, ${f1(220 + r() * 80)} ${f1(y - 120 + r() * 240)}, ${f1(420 + r() * 40)} ${f1(y - 60 + r() * 120)}" stroke="${col}" stroke-opacity="${(.45 + r() * .3).toFixed(2)}" stroke-width="${w | 0}" stroke-linecap="round" fill="none"/>`; }).join('');
  return `<div class="paint"></div>` + S(`<defs><filter id="${id}" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="${r() * 99 | 0}"/><feDisplacementMap in="SourceGraphic" scale="26"/></filter></defs><g filter="url(#${id})">${strokes}</g>`) + '<div class="sheen"></div>';
};
D.stage = () => {
  const cg = uid(), bg = uid();
  const curtain = 'M0 40H124C118 150 102 236 74 296C64 330 70 380 62 430H0Z';
  let val = 'M0 36H390V84'; for (let X = 390; X > 0; X -= 39) val += `Q${X - 19.5} 108 ${X - 39} 84`; val += 'Z';
  return S(`<defs><linearGradient id="${cg}" x1="0" x2="26" gradientUnits="userSpaceOnUse" spreadMethod="reflect"><stop offset="0" stop-color="#6e1010"/><stop offset="1" stop-color="#c9302c"/></linearGradient><linearGradient id="${bg}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity=".08"/></linearGradient></defs><g transform="translate(205 40)"><g class="an" style="animation:sway 9s ease-in-out infinite alternate"><path d="M-12 0L12 0L92 278L-82 278Z" fill="url(#${bg})"/><ellipse cx="5" cy="280" rx="96" ry="20" fill="#fff" fill-opacity=".3"/></g></g><path d="${curtain}" fill="url(#${cg})"/><path d="${curtain}" transform="matrix(-1 0 0 1 390 0)" fill="url(#${cg})"/><rect x="56" y="290" width="26" height="12" rx="4" fill="#f2c45c"/><rect x="308" y="290" width="26" height="12" rx="4" fill="#f2c45c"/><path d="${val}" fill="url(#${cg})"/><path d="M0 36H390" stroke="#f2c45c" stroke-width="4"/>`);
};
D.notes = (c, r) => {
  const ink = '#141414', staffY = (X, k) => 128 + k * 12 + 22 * Math.sin(6.2832 * X / 390);
  let lines = ''; for (let k = 0; k < 5; k++) { let d = ''; for (let X = 0; X <= 780; X += 6) d += (X ? 'L' : 'M') + X + ' ' + f1(staffY(X, k)); lines += `<path d="${d}"/>`; }
  let notes = ''; const one = [];
  for (let i = 0; i < 6; i++) { const X = 30 + i * 65, st = r() * 9 | 0; one.push([X, st, i % 3 === 1]); }
  for (const off of [0, 390]) one.forEach(([X0, st, beam], i) => {
    const X = X0 + off, Y = staffY(X, 4) - st * 6, up = st < 4, sx = up ? X + 7 : X - 7, ey = up ? Y - 36 : Y + 36;
    notes += `<ellipse cx="${f1(X)}" cy="${f1(Y)}" rx="8.5" ry="6" transform="rotate(-22 ${f1(X)} ${f1(Y)})"/><path d="M${f1(sx)} ${f1(Y)}V${f1(ey)}" stroke="${ink}" stroke-width="2.2"/>`;
    if (beam) notes += `<path d="M${f1(sx)} ${f1(ey)}q12 ${up ? 8 : -8} 10 ${up ? 22 : -22}" fill="none" stroke="${ink}" stroke-width="2.4"/>`;
  });
  return S(`<g class="tk"><g fill="none" stroke="${ink}" stroke-opacity=".5" stroke-width="1.6">${lines}</g><g fill="${ink}" fill-opacity=".8">${notes}</g></g>`);
};

export default D;
