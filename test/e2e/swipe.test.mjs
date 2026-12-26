import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { openApp, shutdown, fixture } from './helpers.mjs';

after(shutdown);
const C1 = 'negotiation-20261225010000-00', C2 = 'economics-20261225010100-00';
const sleep = ms => new Promise(r => setTimeout(r, ms));
function swipeSeed() { const s = fixture('seed-basic'); s['settings/main'].feedMode = 'swipe'; return s; }
async function until(fn, ms = 3000) {
  const end = Date.now() + ms;
  for (;;) { const v = await fn(); if (v || Date.now() > end) return v; await sleep(50); }
}
const top = page => page.locator('.stack .sc.s0').getAttribute('data-id');
async function open() {
  const app = await openApp({ seed: swipeSeed() });
  await app.page.locator('.stack .sc.s0').waitFor({ timeout: 5000 });
  return app;
}
async function press(page, dx) {
  const box = await page.locator('.stack .sc.s0').boundingBox();
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.mouse.move(x, y); await page.mouse.down();
  await page.mouse.move(x + dx, y, { steps: 8 });
  return { release: () => page.mouse.up() };
}
const drag = async (page, dx) => (await press(page, dx)).release();

test('drag right past 90 px likes and shows the next card', async () => {
  const { page, dump, close } = await open();
  assert.equal(await top(page), C1);
  await drag(page, 120);
  const db = await until(async () => { const d = await dump(); return d[`requests/req-${C1}`] && d; });
  assert.equal(db[`cards/${C1}`].reaction, 'like');
  assert.equal(await until(async () => (await top(page)) === C2 && C2), C2);
  await close();
});

test('drag left past 90 px marks less', async () => {
  const { page, dump, close } = await open();
  await drag(page, -120);
  assert.ok(await until(async () => (await dump())[`cards/${C1}`].reaction === 'less'));
  assert.equal(await until(async () => (await top(page)) === C2 && C2), C2);
  await close();
});

test('a short drag snaps back and writes nothing', async () => {
  const { page, dump, close } = await open();
  await sleep(400);
  const before = await dump();
  await drag(page, 50);
  await sleep(500);
  assert.deepEqual(await dump(), before);
  assert.equal(await top(page), C1);
  assert.equal(await page.locator('.sheet.on').count(), 0);
  await close();
});

test('stamps show while dragging', async () => {
  const { page, close } = await open();
  const held = await press(page, 100);
  const opacity = await page.locator('.stack .sc.s0 .stamp.yes').evaluate(el => Number(getComputedStyle(el).opacity));
  assert.ok(opacity > 0.9, `opacity ${opacity}`);
  assert.equal(await page.locator('.stack .sc.s0 .stamp.no').evaluate(el => Number(getComputedStyle(el).opacity)), 0);
  await held.release();
  await close();
});

test('Less, Save and More buttons work; tap opens the sheet', async () => {
  const { page, dump, close } = await open();
  await page.locator('.sbtns [data-sb=save]').click();
  assert.ok(await until(async () => (await dump())[`cards/${C1}`].saved === true));
  assert.equal(await top(page), C1);
  await page.locator('.sbtns [data-sb=less]').click();
  assert.ok(await until(async () => (await dump())[`cards/${C1}`].reaction === 'less'));
  assert.equal(await until(async () => (await top(page)) === C2 && C2), C2);
  await page.locator('.sbtns [data-sb=like]').click();
  assert.ok(await until(async () => (await dump())[`cards/${C2}`].reaction === 'like'));
  await until(async () => (await top(page)) !== C2);
  await page.locator('.stack .sc.s0 h2').click();
  await page.locator('.sheet.on').waitFor({ timeout: 2000 });
  await close();
});

test('the top card counts as shown when it reaches the top', async () => {
  const { page, dump, close } = await open();
  assert.ok(await until(async () => (await dump())[`cards/${C1}`].seen === true, 1000));
  assert.equal((await dump())[`cards/${C2}`].seen, false);
  assert.equal(await page.locator('.pill').textContent(), '2 unread');
  await close();
});

// Owner request 2026-12-24: Back brings back the previous card, including cards read in the last 48 hours.
const back = page => page.locator('.sbtns [data-sb=back]');

test('Back brings back the card just swiped, and is off at the start', async () => {
  const { page, close } = await open();
  assert.equal(await back(page).isDisabled(), true);
  await drag(page, 120);
  assert.equal(await until(async () => (await top(page)) === C2 && C2), C2);
  await back(page).click();
  assert.equal(await until(async () => (await top(page)) === C1 && C1), C1);
  assert.equal(await back(page).isDisabled(), true);
  await close();
});

test('cards read in the last 48 hours sit behind the stack, Back reaches them, and Back stays after the last card', async () => {
  const s = swipeSeed(), ago = h => new Date(Date.now() - h * 3600e3).toISOString();
  Object.assign(s[`cards/${C2}`], { seen: true, seenAt: ago(2), lastShownAt: ago(2), reaction: 'less' });
  delete s['cards/negotiation-20261225010200-00'];
  const { page, dump, close } = await openApp({ seed: s });
  await page.locator('.stack .sc.s0').waitFor({ timeout: 5000 });
  assert.equal(await top(page), C1);
  await page.locator('.sbtns [data-sb=save]').click();
  await drag(page, -120);
  await page.locator('.sempty').waitFor({ timeout: 2000 });
  assert.equal(await back(page).isVisible(), true);
  await back(page).click();
  assert.equal(await until(async () => (await top(page)) === C1 && C1), C1);
  await back(page).click();
  assert.equal(await until(async () => (await top(page)) === C2 && C2), C2);
  await sleep(300);
  assert.equal((await dump())[`cards/${C2}`].lastShownAt, s[`cards/${C2}`].lastShownAt, 'a read card shown again writes nothing');
  await close();
});

test('a card swiped left is still reachable with Back after a trip to settings (final review)', async () => {
  const { page, close } = await open();
  await drag(page, -120);
  assert.equal(await until(async () => (await top(page)) === C2 && C2), C2);
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.locator('#sett').waitFor({ timeout: 2000 });
  await page.getByRole('button', { name: 'Cards', exact: true }).click();
  await page.locator('.stack .sc.s0').waitFor({ timeout: 5000 });
  assert.equal(await top(page), C2, 'the card left on top without a swipe comes back on top');
  await back(page).click();
  assert.equal(await until(async () => (await top(page)) === C1 && C1), C1);
  await close();
});

// Task 5: swipe cards with art.
const SUBJECTS = ['digits', 'timeline', 'stamp', 'map', 'balance', 'orbits'];
const artSeed = (n, extra = () => ({})) => {
  const s = { 'settings/main': { feedMode: 'swipe', pileTarget: 120, nightlyCap: 30, pausedUntil: null, onboarded: true, taskUrl: null, timeZone: 'Asia/Jerusalem' },
    'topics/negotiation': { name: 'Negotiation', category: 'business', rank: 1, custom: false, addedAt: '2026-12-24T20:00:00.000Z', likedAt: [], lessAt: [] } };
  for (let i = 0; i < n; i++) s[`cards/negotiation-20261226${String(i).padStart(6, '0')}-00`] = {
    topicId: 'negotiation', big: '1974', minutes: 2, title: `Card ${i}`, hook: 'A short hook for this card.', angle: `a${i}`, drawing: SUBJECTS[i % SUBJECTS.length],
    createdAt: new Date(Date.UTC(2026, 11, 26, 0, 0, i)).toISOString(), runId: 'r', requestId: null, seen: false, seenAt: null, lastShownAt: null,
    reaction: null, reactedAt: null, saved: false, savedAt: null, inReview: false, review: null, ...extra(i) };
  return s;
};
const openArt = async (opts) => { const app = await openApp(opts); await app.page.locator('.stack .sc.s0 .world > *').first().waitFor({ timeout: 5000 }); return app; };
const stackState = page => page.locator('.stack .sc').evaluateAll(els => els.map(el => ({ s: [...el.classList].find(c => /^s\d$/.test(c)), d: el.dataset.d, art: el.querySelector('.world')?.children.length > 0, live: el.classList.contains('live') })));

test('the top card and the two under it have their drawings; only the top one is live', async () => {
  const { page, close } = await openArt({ seed: artSeed(5) });
  const st = await stackState(page);
  assert.deepEqual(st.map(x => [x.s, x.d, x.art, x.live]), [['s2', 'stamp', true, false], ['s1', 'timeline', true, false], ['s0', 'digits', true, true]]);
  const shade = await page.locator('.stack .sc.s0 > .cshade').evaluate(el => [getComputedStyle(el).opacity, getComputedStyle(el).visibility]);
  assert.deepEqual(shade, ['1', 'visible'], 'the shade under the text shows');
  await close();
});

test('after a swipe the new top card has its drawing and is live', async () => {
  const { page, close } = await openArt({ seed: artSeed(5) });
  await drag(page, 120);
  await until(async () => (await page.locator('.stack .sc.s0').getAttribute('data-d')) === 'timeline');
  const st = await stackState(page);
  assert.deepEqual(st.map(x => [x.s, x.d, x.art, x.live]), [['s2', 'map', true, false], ['s1', 'stamp', true, false], ['s0', 'timeline', true, true]]);
  await close();
});

test('the top drawing moves, and stops behind the deep dive and under Reduce Motion', async () => {
  const { page, close } = await openArt({ seed: artSeed(3), testHooks: { countFrames: true } });
  const world = page.locator('.stack .sc.s0 .world');
  const before = await world.innerHTML();
  await sleep(600);
  assert.notEqual(await world.innerHTML(), before, 'the digits change');
  await page.locator('.stack .sc.s0 h2').click();
  await page.locator('.sheet.on').waitFor({ timeout: 2000 }); await sleep(100);
  const held = await page.evaluate(() => window.__artFrames);
  await sleep(500);
  assert.equal(await page.evaluate(() => window.__artFrames), held, 'no frames while the sheet is open');
  await page.locator('.shclose').click(); await sleep(300);
  assert.ok(await page.evaluate(() => window.__artFrames) > held, 'frames resume');
  await close();
  const still = await openArt({ seed: artSeed(3), testHooks: { countFrames: true }, reducedMotion: 'reduce' });
  const w2 = still.page.locator('.stack .sc.s0 .world'), b2 = await w2.innerHTML();
  await sleep(600);
  assert.equal(await w2.innerHTML(), b2);
  assert.equal(await still.page.evaluate(() => window.__artFrames || 0), 0);
  await still.close();
});

test('swipe buttons and the chip are frosted glass; the stack has 28px squircle corners', async () => {
  const { page, close } = await openArt({ seed: artSeed(3) });
  for (const sel of ['.sbtns [data-sb=back] .ic', '.sbtns [data-sb=save] .ic', '.stack .sc.s0 .chip']) {
    assert.match(await page.locator(sel).evaluate(el => getComputedStyle(el).backdropFilter), /blur\(20px\)/, sel);
  }
  const sq = await page.locator('.stack .sc.s0').evaluate(el => ({ r: getComputedStyle(el).getPropertyValue('--r').trim(), mask: getComputedStyle(el).webkitMaskBoxImage }));
  assert.equal(sq.r, '28px');
  assert.match(sq.mask, /svg/);
  assert.match(sq.mask, /28px/);
  await close();
});

test('Review Focus 3: on a small screen the swipe hook stops at 2 lines and the big word fits', async () => {
  const hook = 'This hook is long on purpose. It runs past two lines on a small phone, so the swipe card has to cut it short.';
  const { page, close } = await openArt({ seed: artSeed(3, () => ({ big: '50/30/20', hook })), viewport: { width: 375, height: 667 } });
  const m = await page.locator('.stack .sc.s0').evaluate(el => ({ clamp: getComputedStyle(el.querySelector('.hook')).webkitLineClamp, fits: el.querySelector('.big').scrollWidth <= el.querySelector('.big').clientWidth }));
  assert.deepEqual(m, { clamp: '2', fits: true });
  await close();
});

test('Review Focus 1: markup in the big word stays text on a swipe stamp drawing', async () => {
  const { page, errors, close } = await openArt({ seed: artSeed(3, () => ({ drawing: 'stamp', big: '<img src=x onerror=1>' })) });
  assert.equal(await page.locator('.stack img').count(), 0);
  assert.deepEqual(errors, []);
  await close();
});

test('on a swipe card the shade follows the text block, so a short card keeps the drawing out from under the text', async () => {
  const { page, close } = await openArt({ seed: artSeed(3), viewport: { width: 375, height: 667 } });
  const sh = await page.locator('.stack .sc.s0 > .body').evaluate(el => { const c = getComputedStyle(el, '::before'); return { content: c.content, top: c.top, bg: c.backgroundImage, z: c.zIndex }; });
  assert.equal(sh.content, '""');
  assert.equal(sh.top, '-96px');
  assert.match(sh.bg, /^linear-gradient/);
  assert.equal(sh.z, '-1');
  await close();
});

// Small issues after the final review: the big word must stay on one line on swipe cards too.
test('a long big word stays on one line and inside the swipe card', async () => {
  const { page, close } = await openArt({ seed: artSeed(3, () => ({ big: 'MOMENTUM' })), viewport: { width: 375, height: 667 } });
  const m = await page.locator('.stack .sc.s0').evaluate(el => {
    const b = el.querySelector('.big'), lh = parseFloat(getComputedStyle(b).lineHeight) || parseFloat(getComputedStyle(b).fontSize);
    return { lines: Math.round(b.getBoundingClientRect().height / lh), inside: b.scrollWidth <= b.clientWidth + 1 };
  });
  assert.deepEqual(m, { lines: 1, inside: true });
  await close();
});
