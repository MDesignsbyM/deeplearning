import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { openApp, shutdown, fixture } from './helpers.mjs';

after(shutdown);
const C1 = 'negotiation-20261225010000-00', C3 = 'negotiation-20261225010200-00';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const iso = ms => new Date(ms).toISOString();
async function until(fn, ms = 3000) {
  const end = Date.now() + ms;
  for (;;) { const v = await fn(); if (v || Date.now() > end) return v; await sleep(50); }
}
async function openSettings(seed = fixture('seed-basic')) {
  const app = await openApp({ seed });
  await app.page.locator('.gear').click({ timeout: 5000 });
  await app.page.getByRole('heading', { name: 'Settings', level: 1 }).waitFor({ timeout: 3000 });
  return app;
}

test('Saved lists saved cards newest first and opens the deep dive', async () => {
  const seed = fixture('seed-basic');
  Object.assign(seed[`cards/${C1}`], { saved: true, savedAt: '2026-12-25T08:00:00.000Z', inReview: true });
  Object.assign(seed[`cards/${C3}`], { saved: true, savedAt: '2026-12-25T09:00:00.000Z', inReview: true });
  const { page, close } = await openSettings(seed);
  const row = page.getByRole('button', { name: /Saved cards/ });
  assert.match(await row.textContent(), /2/);
  await row.click();
  await page.getByRole('heading', { name: 'Saved', level: 1 }).waitFor({ timeout: 2000 });
  const titles = await page.locator('.saved .sn').allTextContents();
  assert.deepEqual(titles, ['Your walk-away option sets your power', 'The first number anchors the whole talk']);
  await page.locator('.saved .sn', { hasText: 'The first number' }).click();
  await page.locator('.sheet.on .shbody h3', { hasText: 'What anchoring is' }).waitFor({ timeout: 2000 });
  await page.locator('.shbody').getByRole('button', { name: 'Saved', exact: true }).click();
  await until(async () => (await page.locator('.saved .sn').count()) === 1);
  assert.equal(await page.locator('.saved .sn').count(), 1);
  await close();
});

test('last run line', async () => {
  const seed = fixture('seed-basic');
  seed['runs/run-20261225-0107'] = { kind: 'night', startedAt: iso(Date.now() - 6 * 3600e3), finishedAt: iso(Date.now() - 5.5 * 3600e3), status: 'cap-reached', cardsWritten: 28, byTopic: {}, note: '' };
  const { page, close } = await openSettings(seed);
  await page.getByText('Last night: 28 cards, stopped: cap reached').waitFor({ timeout: 2000 });
  await close();
});

test('pause for 24 hours and resume', async () => {
  const { page, dump, close } = await openSettings();
  const sw = page.getByRole('switch', { name: 'Pause research for 24 hours' });
  assert.equal(await sw.getAttribute('aria-checked'), 'false');
  const t0 = Date.now();
  await sw.click();
  const paused = await until(async () => (await dump())['settings/main'].pausedUntil);
  assert.ok(Math.abs(Date.parse(paused) - (t0 + 864e5)) < 5000, paused);
  await page.getByText('Paused for 23 h 59 min').waitFor({ timeout: 2000 });
  assert.equal(await sw.getAttribute('aria-checked'), 'true');
  await page.getByText('Research is paused.').waitFor({ timeout: 2000 });
  await sw.click();
  assert.ok(await until(async () => (await dump())['settings/main'].pausedUntil === null));
  assert.equal(await sw.getAttribute('aria-checked'), 'false');
  assert.equal((await dump())['settings/main'].taskUrl, 'https://claude.ai/code/routines/trig_example');
  await close();
});

test('Research now opens the task page; hidden when not set up', async () => {
  let app = await openSettings();
  const url = 'https://claude.ai/code/routines/trig_example';
  assert.equal(await app.page.getByRole('link', { name: 'Research now' }).getAttribute('href'), url);
  assert.equal(await app.page.getByRole('link', { name: 'Turn research off or on' }).getAttribute('href'), url);
  await app.close();
  const seed = fixture('seed-basic');
  seed['settings/main'].taskUrl = null;
  app = await openSettings(seed);
  await app.page.getByText("Research link isn't set up yet").waitFor({ timeout: 2000 });
  assert.equal(await app.page.getByRole('link', { name: 'Research now' }).count(), 0);
  await app.close();
});

test("tonight's allocation bar shows one segment per planned topic", async () => {
  const { page, close } = await openSettings();
  await page.locator('.nbar i').first().waitFor({ timeout: 2000 });
  assert.equal(await page.locator('.nbar i').count(), 2);
  const legend = await page.locator('.nleg').textContent();
  assert.match(legend, /Negotiation \+\d+/);
  assert.match(legend, /Economics \+\d+/);
  await close();
});

test('feed style switch writes feedMode and swaps the feed', async () => {
  const { page, dump, close } = await openSettings();
  const seg = page.getByRole('group', { name: 'Feed style' });
  assert.equal(await seg.getByRole('button', { name: 'Scroll' }).getAttribute('aria-pressed'), 'true');
  await seg.getByRole('button', { name: 'Swipe' }).click();
  assert.ok(await until(async () => (await dump())['settings/main'].feedMode === 'swipe'));
  assert.equal(await seg.getByRole('button', { name: 'Swipe' }).getAttribute('aria-pressed'), 'true');
  await page.getByRole('button', { name: 'Cards', exact: true }).click();
  await page.locator('.stack .sc.s0').waitFor({ timeout: 2000 });
  assert.equal(await page.locator('.snap').count(), 0);
  await close();
});

test('less prompt offers to move a topic down', async () => {
  const seed = fixture('seed-basic');
  seed['topics/negotiation'].lessAt = [1, 2, 3].map(h => iso(Date.now() - h * 3600e3));
  const { page, dump, close } = await openSettings(seed);
  await page.getByText('Move Negotiation down?').waitFor({ timeout: 2000 });
  await page.getByRole('button', { name: 'Move down' }).click();
  const db = await until(async () => { const d = await dump(); return d['topics/negotiation'].rank === 2 && d; });
  assert.equal(db['topics/negotiation'].rank, 2);
  assert.equal(db['topics/economics'].rank, 1);
  await until(async () => (await page.getByText('Move Negotiation down?').count()) === 0);
  assert.equal(await page.getByText('Move Negotiation down?').count(), 0);
  await close();
});

// Task 7: Saved art and the monochrome, matte Settings.
import { shares } from '../../app/js/logic/allocation.js';
const savedSeed = n => {
  const seed = fixture('seed-basic');
  Object.keys(seed).filter(k => k.startsWith('cards/')).slice(0, n).forEach((k, i) => Object.assign(seed[k], { saved: true, savedAt: `2026-12-25T0${i}:00:00.000Z`, drawing: ['stamp', 'tokens', 'balance', 'orbits'][i % 4] }));
  return seed;
};

test('topic rows show rank squircles 1..n, and move to top renumbers them', async () => {
  const { page, close } = await openSettings();
  await page.locator('.tlist .rk').first().waitFor({ timeout: 2000 });
  const n = await page.locator('.tlist li').count();
  assert.deepEqual(await page.locator('.tlist .rk').allTextContents(), Array.from({ length: n }, (_, i) => String(i + 1)));
  assert.equal(await page.locator('.tlist .dot').count(), 0);
  const second = await page.locator('.tlist li').nth(1).getAttribute('data-id');
  await page.locator('.tlist li').nth(1).locator('[data-top]').click();
  assert.equal(await page.locator(`.tlist li[data-id="${second}"] .rk`).textContent(), '1');
  assert.deepEqual(await page.locator('.tlist .rk').allTextContents(), Array.from({ length: n }, (_, i) => String(i + 1)));
  await close();
});

test('each topic shows one mark per card of its goal, ready ones solid, all on one line', async () => {
  const seed = fixture('seed-basic');
  const topics = Object.entries(seed).filter(([k]) => k.startsWith('topics/')).map(([k, t]) => ({ id: k.slice(7), ...t })).sort((a, b) => a.rank - b.rank);
  const goal = shares(topics, seed['settings/main'].pileTarget);
  const ready = {};
  for (const [k, c] of Object.entries(seed)) if (k.startsWith('cards/') && !c.seen) ready[c.topicId] = (ready[c.topicId] || 0) + 1;
  const { page, close } = await openSettings(seed);
  await page.locator('.tlist .segs').first().waitFor({ timeout: 2000 });
  const rows = await page.locator('.tlist li').evaluateAll(lis => lis.map(li => {
    const marks = [...li.querySelectorAll('.segs i')];
    return { id: li.dataset.id, n: marks.length, r: li.querySelectorAll('.segs i.r').length, tops: new Set(marks.map(m => m.offsetTop)).size, w: Math.round(marks[0].getBoundingClientRect().width * 10) };
  }));
  for (const row of rows) {
    assert.equal(row.n, goal[row.id], `${row.id} marks`);
    assert.equal(row.r, Math.min(ready[row.id] || 0, goal[row.id]), `${row.id} ready`);
    assert.equal(row.tops, 1, `${row.id} on one line`);
  }
  assert.equal(new Set(rows.map(r => r.w)).size, 1, 'every mark has the same width');
  const legend = await page.locator('.legend').textContent();
  assert.match(legend, /^Each mark is one card\./);
  assert.match(legend, /Ready/); assert.match(legend, /Coming tonight/);
  await close();
});

test('Settings is monochrome and matte: ink accents, muted topic colors, a dark night panel', async () => {
  const { page, close } = await openSettings();
  await page.locator('.nbar i').first().waitFor({ timeout: 2000 });
  const ink = await page.locator('#sett').evaluate(el => getComputedStyle(el).color);
  assert.equal(await page.locator('.row.addrow').evaluate(el => getComputedStyle(el).color), ink, 'Add topics is ink, not blue');
  const rk = await page.locator('.tlist .rk').first().evaluate(el => [el.style.getPropertyValue('--c'), getComputedStyle(el).backgroundColor]);
  assert.ok(rk[1] && rk[1] !== 'rgba(0, 0, 0, 0)', 'has a background');
  const raw = await page.evaluate(c => { const d = document.createElement('i'); d.style.color = c; document.body.append(d); const v = getComputedStyle(d).color; d.remove(); return v; }, rk[0]);
  assert.notEqual(rk[1], raw, 'the rank color is muted');
  assert.equal(await page.locator('.night').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(21, 21, 23)');
  assert.match(await page.locator('#topics-slot').evaluate(el => getComputedStyle(el.closest('.ios')).backgroundImage), /svg/, 'matte grain');
  await close();
});

test('the Saved row peeks at up to 3 cards, still, with their drawings', async () => {
  const { page, close } = await openSettings(savedSeed(3));
  await page.locator('.peek .mini').first().waitFor({ timeout: 2000 });
  assert.equal(await page.locator('.peek .mini').count(), 3);
  assert.deepEqual(await page.locator('.peek .mini').evaluateAll(els => els.map(el => el.querySelector('.world').children.length > 0)), [true, true, true]);
  // The drawing fills the scaled-down card (390px at .15), not an icon-sized box.
  for (const w of await page.locator('.peek .mini .world>svg').evaluateAll(els => els.map(el => el.getBoundingClientRect().width))) assert.ok(w > 50, `drawing width ${w}`);
  assert.equal(await page.locator('.peek .live').count(), 0);
  await close();
});

test('the Saved list shows each card with its own drawing', async () => {
  const { page, close } = await openSettings(savedSeed(3));
  await page.getByRole('button', { name: /Saved cards/ }).click();
  await page.getByRole('heading', { name: 'Saved', level: 1 }).waitFor({ timeout: 2000 });
  assert.deepEqual(await page.locator('.saved .thumb').evaluateAll(els => els.map(el => el.querySelector('.world').children.length > 0)), [true, true, true]);
  for (const w of await page.locator('.saved .thumb .world>svg').evaluateAll(els => els.map(el => el.getBoundingClientRect().width))) assert.ok(w > 70, `drawing width ${w}`);
  await close();
});

test('the Settings title bar turns frosted once scrolled past 30px', async () => {
  const { page, close } = await openSettings();
  const nav = page.locator('.screen.ios .nav').first();
  assert.equal(await nav.evaluate(el => el.classList.contains('bar')), false);
  await page.locator('#sett').evaluate(el => { el.closest('.ios').scrollTop = 120; });
  await until(async () => nav.evaluate(el => el.classList.contains('bar')));
  assert.match(await nav.evaluate(el => getComputedStyle(el).backdropFilter), /blur/);
  await page.locator('#sett').evaluate(el => { el.closest('.ios').scrollTop = 0; });
  await until(async () => !(await nav.evaluate(el => el.classList.contains('bar'))));
  assert.equal(await nav.evaluate(el => el.classList.contains('bar')), false);
  await close();
});

// One topic per category: rank numbers and ready marks stay readable in light and dark mode.
import { CATEGORIES, TOPICS } from '../../app/js/catalog.js';
test('rank numbers and marks stay readable for every category, light and dark, with names on one line', async () => {
  const seed = fixture('seed-basic');
  for (const k of Object.keys(seed)) if (k.startsWith('topics/') || k.startsWith('cards/') || k.startsWith('deep/')) delete seed[k];
  CATEGORIES.forEach((c, i) => {
    const t = TOPICS.find(x => x.cat === c.id);
    seed[`topics/${t.id}`] = { name: t.name, category: c.id, rank: i + 1, custom: false, addedAt: '2026-12-20T20:00:00.000Z', likedAt: [], lessAt: [] };
    seed[`cards/${t.id}-20261225010000-00`] = { topicId: t.id, big: '1', minutes: 3, title: 'T', hook: 'H', angle: 'a', createdAt: '2026-12-25T01:00:00.000Z', runId: 'r', seen: false };
  });
  const { page, close } = await openSettings(seed);
  await page.locator('.tlist .segs i.r').first().waitFor({ timeout: 2000 });
  const measure = () => page.evaluate(() => {
    const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const rgb = c => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => v / 255); };
    const Y = c => rgb(c).map(v => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
    const cr = (a, b) => { const [x, y] = [Y(a), Y(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
    return [...document.querySelectorAll('.tlist li')].map(li => {
      const rk = li.querySelector('.rk'), mark = li.querySelector('.segs i.r'), tn = li.querySelector('.tn');
      const card = getComputedStyle(li).backgroundColor, sq = getComputedStyle(rk).backgroundColor;
      return { id: li.dataset.id, number: cr(getComputedStyle(rk).color, sq), mark: cr(getComputedStyle(mark).backgroundColor, card),
        lines: Math.round(tn.getBoundingClientRect().height / parseFloat(getComputedStyle(tn).lineHeight)) };
    });
  });
  for (const scheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme: scheme });
    for (const r of await measure()) {
      assert.ok(r.number >= 3.5, `${scheme} ${r.id} rank number ${r.number.toFixed(2)}`);
      assert.ok(r.mark >= 2.5, `${scheme} ${r.id} ready mark ${r.mark.toFixed(2)}`);
      assert.equal(r.lines, 1, `${scheme} ${r.id} name on one line`);
    }
  }
  await close();
});

test('in Add topics, the back button scrolls away and never covers the search box', async () => {
  const { page, close } = await openSettings();
  await page.getByRole('button', { name: 'Add topics' }).click();
  await page.locator('.bres .chips button').first().waitFor({ timeout: 2000 });
  await page.locator('.bscroll').evaluate(el => { el.scrollTop = 500; });
  await page.waitForTimeout(100);
  const [back, search] = await Promise.all([page.locator('.browse .back').boundingBox(), page.locator('.browse .sbox').boundingBox()]);
  const overlap = back && back.y < search.y + search.height && back.y + back.height > search.y && back.x < search.x + search.width && back.x + back.width > search.x;
  assert.equal(overlap, false, `back ${JSON.stringify(back)} search ${JSON.stringify(search)}`);
  await close();
});

// Final review, finding 2: Saved rebuilt every thumbnail on every card change (289 ms with 30 saved at 4x throttle).
test('Saved keeps its rows when a change does not touch them, and still drops an unsaved card', async () => {
  const seed = fixture('seed-basic');
  Object.assign(seed[`cards/${C1}`], { saved: true, savedAt: '2026-12-25T08:00:00.000Z', inReview: true });
  Object.assign(seed[`cards/${C3}`], { saved: true, savedAt: '2026-12-25T09:00:00.000Z', inReview: true });
  const { page, close } = await openSettings(seed);
  await page.getByRole('button', { name: /Saved cards/ }).click();
  await page.getByRole('heading', { name: 'Saved', level: 1 }).waitFor({ timeout: 2000 });
  await page.evaluate(() => { document.querySelector('.slist li').__kept = true; });
  await page.locator('.saved .sn', { hasText: 'The first number' }).click();
  await page.locator('.sheet.on .shbody h3', { hasText: 'What anchoring is' }).waitFor({ timeout: 2000 });
  await page.locator('.shbtns [data-sheet=deeper]').click();
  await until(async () => (await page.locator('.shbtns [data-sheet=deeper]').getAttribute('aria-pressed')) === 'true');
  await sleep(300);
  assert.equal(await page.evaluate(() => document.querySelector('.slist li').__kept === true), true, 'More does not rebuild the list');
  await page.locator('.shbody').getByRole('button', { name: 'Saved', exact: true }).click();
  await until(async () => (await page.locator('.saved .sn').count()) === 1);
  assert.equal(await page.locator('.saved .sn').count(), 1);
  await close();
});
