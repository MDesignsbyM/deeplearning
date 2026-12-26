// Contact sheets for the visual check: node dev/shots.mjs
// Renders the app through dev/serve.mjs and the fake db, lays the screenshots
// out in grids, writes them to dev/out/ and prints their paths.
// Google Fonts and cdnjs load for real, so type looks as close to the phone as Chromium allows.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { serve } from './serve.mjs';
import { MENU, GENERAL_IDS } from '../app/js/art/menu.js';
import { resolveArt } from '../app/js/art/render.js';
import { TOPICS, CATEGORIES, topicMeta } from '../app/js/catalog.js';

const { chromium, devices } = createRequire(import.meta.url)('playwright');
const OUT = new URL('./out/', import.meta.url).pathname;
const ALLOW = new Set(['fonts.googleapis.com', 'fonts.gstatic.com', 'cdnjs.cloudflare.com']);
const PHONE = { width: 390, height: 844 };
const SIZES = [{ width: 375, height: 667 }, { width: 390, height: 664 }, { width: 390, height: 844 }, { width: 430, height: 932 }];
const SETTINGS = { feedMode: 'scroll', pileTarget: 120, nightlyCap: 30, pausedUntil: null, onboarded: true, taskUrl: 'https://claude.ai/code/x', timeZone: 'Asia/Jerusalem' };
const BIGS = ['1974', '3', '¾', '50%', 'AI', 'Why', '12', 'x2'];
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

// ----- seeds -----
const topicDoc = (t, rank) => t.custom
  ? { name: t.name, rank, custom: true, addedAt: '2026-12-20T20:00:00.000Z', likedAt: [], lessAt: [] }
  : { name: topicMeta(t).name, category: TOPICS.find(x => x.id === t.id)?.cat, rank, custom: false, addedAt: '2026-12-20T20:00:00.000Z', likedAt: [], lessAt: [] };
let made = 0;
const cardDoc = (topicId, o) => ({ topicId, minutes: 3, angle: `a${++made}`, createdAt: new Date(Date.UTC(2026, 11, 26, 0, 0, made)).toISOString(), runId: 'r', seen: false, ...o });
// A card id whose general backdrop (when drawing is "none") is the one asked for.
function idForBackdrop(topic, d) {
  for (let k = 0; k < 100000; k++) {
    const id = `${topic.id}-202612260${String(k).padStart(5, '0')}-00`;
    if (resolveArt({ id, drawing: 'none' }, topicMeta(topic)).d === d) return id;
  }
  throw new Error(`no id gives backdrop ${d}`);
}
function seedOf(topics, cards) {
  const seed = { 'settings/main': SETTINGS };
  topics.forEach((t, i) => { seed[`topics/${t.id}`] = topicDoc(t, i + 1); });
  cards.forEach((c, i) => { seed[`cards/${c.id || `${c.topicId}-20261226010000-${String(i).padStart(2, '0')}`}`] = cardDoc(c.topicId, c.doc); });
  return seed;
}

// ----- browser -----
let server, browser;
async function open(seed, { viewport = PHONE, scheme = 'light', dsf = 1 } = {}) {
  const { defaultBrowserType, ...iphone } = devices['iPhone 13'];
  const context = await browser.newContext({ ...iphone, viewport, deviceScaleFactor: dsf, colorScheme: scheme });
  const origin = new URL(server.url).origin;
  await context.route(u => u.origin !== origin && !ALLOW.has(u.hostname), r => r.fulfill({ status: 200, body: '' }));
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.addInitScript(s => { window.__SEED__ = s; }, seed);
  await page.goto(`${server.url}/`);
  await page.evaluate(() => document.fonts.ready);
  return { page, errors, close: () => context.close() };
}
const drawn = el => new Promise(done => {
  const t0 = performance.now();
  (function wait() { if (el.querySelector('.world')?.children.length || performance.now() - t0 > 3000) done(); else requestAnimationFrame(wait); })();
});
// One screenshot per feed card, in feed order.
async function feedShots(seed, opts = {}) {
  const { page, errors, close } = await open(seed, opts);
  const cards = page.locator('.snap .c[data-id]');
  await cards.first().waitFor();
  const out = [];
  for (let i = 0, n = await cards.count(); i < n; i++) {
    await page.evaluate(k => { const s = document.querySelector('.snap'); s.scrollTop = k * s.clientHeight; }, i);
    await cards.nth(i).evaluate(drawn);
    await page.waitForTimeout(350);
    out.push({ id: await cards.nth(i).getAttribute('data-id'), d: await cards.nth(i).getAttribute('data-d'), png: await page.screenshot() });
  }
  if (errors.length) throw new Error(`page errors: ${errors.join(' | ')}`);
  await close();
  return out;
}
async function sheet(name, title, note, items, { cols, scale = 0.5 }) {
  const width = Math.max(...items.map(x => x.w || PHONE.width)) * scale;
  const context = await browser.newContext({ viewport: { width: Math.ceil(cols * (width + 14) + 30), height: 600 }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  await page.setContent(`<!doctype html><meta charset="utf-8"><style>
    body{margin:0;padding:16px;background:#fff;color:#111;font:600 13px/1.3 -apple-system,system-ui,sans-serif}
    h1{font-size:22px;margin:0 0 2px}p{margin:0 0 14px;color:#555;font-weight:500}
    main{display:grid;grid-template-columns:repeat(${cols},${width}px);gap:16px 14px;align-items:start}
    figure{margin:0}img{display:block;border-radius:8px;outline:1px solid #ddd}figcaption{margin-top:5px}</style>
    <h1>${esc(title)}</h1><p>${esc(note)}</p><main>${items.map(x =>
      `<figure><img style="width:${(x.w || PHONE.width) * scale}px" src="data:image/png;base64,${x.png.toString('base64')}"><figcaption>${esc(x.label)}</figcaption></figure>`).join('')}</main>`);
  const path = `${OUT}${name}.jpg`;
  await page.screenshot({ path, fullPage: true, type: 'jpeg', quality: 88 });
  await context.close();
  return path;
}

// ----- sheet 1: all 59 drawings on yellow -----
async function yellowSheet() {
  const topic = { id: 'business-rules' };
  const subjects = MENU.filter(m => !GENERAL_IDS.includes(m.id));
  const cards = [
    ...subjects.map((m, i) => ({ topicId: topic.id, doc: { drawing: m.id, big: BIGS[i % BIGS.length], title: `${m.name}: a card title that runs onto two lines`, hook: m.fits } })),
    ...GENERAL_IDS.map((d, i) => ({ id: idForBackdrop(topic, d), topicId: topic.id, doc: { drawing: 'none', big: BIGS[i % BIGS.length], title: `${d}: a general backdrop, used when nothing fits`, hook: 'Shown when no drawing fits the card.' } })),
  ];
  const order = [...subjects.map(m => m.id), ...GENERAL_IDS];
  const shots = (await feedShots(seedOf([topic], cards))).sort((a, b) => order.indexOf(a.d) - order.indexOf(b.d));
  if (shots.length !== 59 || new Set(shots.map(s => s.d)).size !== 59) throw new Error(`yellow sheet has ${shots.length} cards`);
  return sheet('1-yellow', 'All 59 drawings on yellow', 'Business rules and Culture cards are yellow. On yellow, drawings switch to dark lines. Each label is the drawing name; the last 12 are general backdrops.',
    shots.map((s, i) => ({ ...s, label: `${i + 1}. ${MENU.find(m => m.id === s.d).name}` })), { cols: 8, scale: 0.42 });
}

// ----- sheet 2: one card per card color -----
const SAMPLE_TEXT = {
  business: ['3', 'Three questions that open any negotiation', 'Ask, listen, then name a number.'],
  money: ['2%', 'Why central banks aim for 2% inflation', 'A little inflation keeps money moving.'],
  mind: ['Why', 'Why we remember the bad day more than the good week', 'Your brain treats losses as louder.'],
  science: ['C₆H₆', 'The ring that a dream helped a chemist find', 'Benzene is six carbons holding hands.'],
  history: ['1215', 'The 1215 deal that limited a king', 'Barons forced King John to sign.'],
  society: ['8 bn', 'How the world reached eight billion people', 'Fewer babies die, so more grow up.'],
  tech: ['¾', 'Chatbots read text in small pieces called tokens', 'A word can be one token or three.'],
  health: ['7 h', 'Why seven hours of sleep is the floor, not the goal', 'Short sleep adds up like debt.'],
  culture: ['1974', 'The 1974 rule that still shapes your paycheck', 'One law set how pensions work.'],
  nature: ['40%', 'Forests store about 40% of land carbon', 'Old trees hold the most.'],
};
async function colorSheet() {
  const groupOf = { tech: 'ai' };
  const picks = CATEGORIES.map(c => {
    const t = TOPICS.find(x => x.cat === c.id && topicMeta({ id: x.id }).color === c.color);
    const [big, title, hook] = SAMPLE_TEXT[c.id];
    return { topic: { id: t.id }, label: `${c.name} ${c.color}`, doc: { drawing: MENU.find(m => m.group === (groupOf[c.id] || c.id))?.id || 'none', big, title, hook } };
  });
  picks.push(
    { topic: { id: 'personal-finance' }, label: 'Personal finance #0E7A4F', doc: { drawing: 'stacks', big: '50/30/20', title: 'The 50/30/20 way to split a paycheck', hook: 'Needs, wants, then savings.' } },
    { topic: { id: 'learning-how-to-learn' }, label: 'Learning how to learn #0B6E7A', doc: { drawing: 'none', big: '20 min', title: 'Why short study sessions beat one long night', hook: 'Spacing gives memory time to set.' } },
    { topic: { id: 'sourdough', custom: true, name: 'Sourdough baking' }, label: 'Your own topic #3D3D3D', doc: { drawing: 'none', big: '72 h', title: 'What a slow rise does to the taste of bread', hook: 'Time lets the yeast make flavor.' } },
  );
  const topics = picks.map(p => p.topic);
  const shots = await feedShots(seedOf(topics, picks.map(p => ({ topicId: p.topic.id, doc: p.doc }))));
  const byTopic = new Map(shots.map(s => [s.id.split('-2026')[0], s]));
  return sheet('2-colors', 'One card per card color', 'The 10 topic families, plus the two topics with their own color and a topic you type yourself.',
    picks.map(p => ({ ...byTopic.get(p.topic.id), label: p.label })), { cols: 7, scale: 0.5 });
}

// ----- sheet 3: six cards on three phone sizes -----
async function sizesSheet() {
  const picks = [
    { topic: { id: 'personal-finance' }, doc: { drawing: 'stacks', big: '50/30/20', title: 'The 50/30/20 way to split a paycheck, and when to bend it', hook: 'Half for needs, a third for wants, a fifth for savings. The split is a start, not a law, and rent in a big city can break it on day one.' } },
    { topic: { id: 'artificial-intelligence' }, doc: { drawing: 'tokens', big: '¾', title: 'Chatbots read text in small pieces called tokens', hook: 'A token is about three quarters of a word. Long or rare words split into several, which is why a page costs more than you think.' } },
    { topic: { id: 'science' }, doc: { drawing: 'molecule', big: 'C₆H₆', title: 'The ring that a dream helped a chemist find', hook: 'Kekulé said he dreamed of a snake biting its tail. Benzene turned out to be a ring of six carbon atoms.' } },
    { topic: { id: 'business-rules' }, doc: { drawing: 'timeline', big: '1974', title: 'The 1974 rule that still shapes your paycheck', hook: 'A US law set the rules for workplace pensions after a car maker closed and left workers with nothing.' } },
    { topic: { id: 'history' }, doc: { drawing: 'stamp', big: 'Middle', title: 'Why the Middle Ages were not as dark as you were told', hook: 'Universities, eyeglasses and mechanical clocks all came from this time. The dark label came later.' } },
    { topic: { id: 'sourdough', custom: true, name: 'Sourdough baking' }, doc: { drawing: 'none', big: '72 h', title: 'What a slow rise does to the taste of bread', hook: 'Time lets the yeast and bacteria make acids and flavor that a fast rise never reaches.' } },
  ];
  const seed = seedOf(picks.map(p => p.topic), picks.map(p => ({ topicId: p.topic.id, doc: p.doc })));
  const items = [];
  for (const vp of SIZES) {
    const shots = await feedShots(seed, { viewport: vp });
    const byTopic = new Map(shots.map(s => [s.id.split('-2026')[0], s]));
    for (const p of picks) items.push({ ...byTopic.get(p.topic.id), w: vp.width, label: `${vp.width}×${vp.height}  ${p.doc.big}` });
  }
  return sheet('3-sizes', 'Six cards on four screens', 'Rows: small iPhone (SE, 375×667), the Claude app on a regular iPhone (390×664), regular iPhone in a browser (390×844), large (Pro Max, 430×932). No drawing touches the big word, and no text is cut off.',
    items, { cols: 6, scale: 0.5 });
}

// ----- sheet 4: Settings, Saved and the deep dive -----
const DEEP = { sections: [
  { heading: 'What a token is', body: 'A token is a small piece of text. It can be a whole short word, part of a longer word, or a space and punctuation.\nModels count everything in tokens.' },
  { heading: 'Why it matters', body: 'A long document can hit the limit faster than you expect, because rare words split into several tokens.' },
  { heading: 'Words to know', body: 'Token: a small piece of text a model reads.\nContext window: how many tokens a model can look at at once.' },
], sources: [{ title: 'How tokenizers work', url: 'https://example.com/a' }] };
async function screensSheet() {
  const ids = ['business-operations', 'artificial-intelligence', 'science', 'management', 'leadership', 'negotiation', 'economics', 'personal-finance', 'business-rules', 'psychology', 'learning-how-to-learn', 'communication'];
  const ready = [9, 17, 4, 14, 0, 11, 3, 8, 6, 5, 3, 1];
  const cards = ids.flatMap((id, i) => Array.from({ length: ready[i] }, () => ({ topicId: id, doc: { big: '3', drawing: 'none', title: 'A card', hook: 'Hook.' } })));
  const saved = [['artificial-intelligence', 'tokens', '¾', 'Chatbots read text in small pieces called tokens'], ['business-rules', 'timeline', '1974', 'The 1974 rule that still shapes your paycheck'], ['negotiation', 'balance', '3', 'Your walk-away option sets your power']];
  const seed = seedOf(ids.map(id => ({ id })), cards);
  saved.forEach(([t, d, big, title], i) => {
    const id = `${t}-20261225090000-0${i}`;
    seed[`cards/${id}`] = cardDoc(t, { drawing: d, big, title, hook: 'Hook.', saved: true, savedAt: `2026-12-26T0${9 - i}:00:00.000Z` });
    seed[`deep/${id}`] = DEEP;
  });
  const items = [];
  for (const scheme of ['light', 'dark']) {
    const { page, close } = await open(seed, { scheme });
    await page.locator('.gear').click();
    await page.locator('.tlist .rk').first().waitFor();
    await page.waitForTimeout(400);
    items.push({ png: await page.screenshot(), label: `Settings, ${scheme}` });
    await page.getByRole('button', { name: /Saved cards/ }).click();
    await page.locator('.saved .thumb').first().waitFor();
    await page.waitForTimeout(300);
    items.push({ png: await page.screenshot(), label: `Saved, ${scheme}` });
    for (const title of ['Chatbots read', 'The 1974 rule']) {
      await page.locator('.saved .sn', { hasText: title }).click();
      await page.locator('.sheet.on dl.gloss').waitFor();
      await page.waitForFunction(() => document.querySelector('.sheet').getAnimations().length === 0);
      items.push({ png: await page.screenshot(), label: `Deep dive, ${scheme}` });
      await page.locator('.shclose').click();
      await page.waitForFunction(() => !document.querySelector('.sheet.on'));
    }
    await close();
  }
  return sheet('4-screens', 'Settings, Saved and the deep dive', 'Light mode on the first row, dark mode on the second.', items, { cols: 4, scale: 0.5 });
}

mkdirSync(OUT, { recursive: true });
server = await serve({ port: 0 });
browser = await chromium.launch();
try {
  for (const make of [yellowSheet, colorSheet, sizesSheet, screensSheet]) console.log(await make());
} finally {
  await browser.close(); await server.close();
}
