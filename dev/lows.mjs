// How far down each subject drawing reaches: node dev/lows.mjs
// Draws every subject drawing with 16 seeds and three big words, measures the lowest shape in
// drawing units, and writes app/js/art/lows.js. Run it again after changing a drawing.
// Left out of the measure: full-width rules and full-card shapes (grids, skies). Left out of the table:
// digits and painted, which fill the card behind the text on purpose.
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { serve } from './serve.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const BACKGROUNDS = ['digits', 'painted'];
const server = await serve({ port: 0 });
const base = server.url;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 500, height: 1200 } });
await page.goto(base + '/css/art.css'); await page.setContent('<!doctype html><title>lows</title>');
const lows = await page.evaluate(async skip => {
  const { resolveArt, artSVG } = await import('/js/art/render.js');
  const { SUBJECT_IDS } = await import('/js/art/menu.js');
  const { topicMeta } = await import('/js/catalog.js');
  document.head.insertAdjacentHTML('beforeend', '<link rel="stylesheet" href="/css/art.css">');
  await new Promise(r => setTimeout(r, 300));
  const box = document.createElement('div');
  box.className = 'world';
  box.style.cssText = 'position:absolute;inset:auto;top:0;left:0;width:390px;height:1080px';
  document.body.append(box);
  const skipSel = 'defs,clipPath,mask,pattern,filter,linearGradient,radialGradient,symbol,marker';
  const out = {};
  for (const d of SUBJECT_IDS) {
    if (skip.includes(d)) continue;
    let low = -Infinity;
    for (let k = 0; k < 16; k++) for (const big of ['1974', '50/30/20', '3']) {
      box.innerHTML = artSVG(resolveArt({ id: `low-${d}-${k}`, drawing: d, big }, topicMeta('negotiation')));
      const svg = box.querySelector(':scope>svg');
      if (!svg) continue;
      const top = svg.getBoundingClientRect().top;
      for (const el of box.querySelectorAll('svg :is(path,circle,ellipse,rect,line,polyline,polygon,text,use,image)')) {
        if (el.closest(skipSel)) continue;
        const r = el.getBoundingClientRect();
        if ((!r.width && !r.height) || (r.width > 351 && (r.height > 338 || r.height < 1))) continue;
        low = Math.max(low, r.bottom - top - 118);
      }
    }
    out[d] = low > -Infinity ? Math.ceil(low) : null;
  }
  return out;
}, BACKGROUNDS);
await browser.close(); await server.close();
const none = Object.keys(lows).filter(d => lows[d] === null);
for (const d of none) delete lows[d];
const body = Object.entries(lows).map(([d, y]) => `  ${d}: ${y},`).join('\n');
writeFileSync(new URL('../app/js/art/lows.js', import.meta.url), `// How far down each subject drawing reaches, in drawing units (390 wide; y 0 is the top of a
// 390x844 card). Written by: node dev/lows.mjs. On short screens a card lifts its drawing so this
// line clears the big word. Left out: digits and painted (they fill the card on purpose) and drawings made of
// page elements instead of shapes (${none.join(', ')}).
export const LOW = Object.freeze({
${body}
});
`);
console.log('no shapes (drawn with page elements, never lifted):', none.join(', ') || 'none');
console.log(Object.entries(lows).sort((a, b) => b[1] - a[1]).map(([d, y]) => `${d} ${y}`).join('  '));
