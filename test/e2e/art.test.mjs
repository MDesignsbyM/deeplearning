// Feed cards with art (aesthetic pass, Task 3).
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { openApp, shutdown } from './helpers.mjs';
import { MENU, GENERAL_IDS, SUBJECT_IDS } from '../../app/js/art/menu.js';
import { resolveArt } from '../../app/js/art/render.js';
import { topicMeta } from '../../app/js/catalog.js';

after(shutdown);
const SETTINGS = { feedMode: 'scroll', pileTarget: 120, nightlyCap: 30, pausedUntil: null, onboarded: true, taskUrl: null, timeZone: 'Asia/Jerusalem' };
const TOPIC = { name: 'Negotiation', category: 'business', rank: 1, custom: false, addedAt: '2026-12-24T20:00:00.000Z', likedAt: [], lessAt: [] };
const idOf = i => `negotiation-20261226${String(i).padStart(6, '0')}-00`;
const cardDoc = (i, extra = {}) => ({
  topicId: 'negotiation', big: '1974', minutes: 2, title: `Card number ${i}`, hook: 'A short hook for this card.', angle: `angle ${i}`,
  createdAt: new Date(Date.UTC(2026, 11, 26, 0, 0, i)).toISOString(), runId: 'run-20261226-0107', requestId: null,
  seen: false, seenAt: null, lastShownAt: null, reaction: null, reactedAt: null, saved: false, savedAt: null, inReview: false, review: null, ...extra,
});
const seedOf = docs => ({ 'settings/main': SETTINGS, 'topics/negotiation': TOPIC, ...Object.fromEntries(docs.map(([id, d]) => [`cards/${id}`, d])) });
const many = (n, extra = () => ({})) => seedOf(Array.from({ length: n }, (_, i) => [idOf(i), cardDoc(i, { drawing: SUBJECT_IDS[i % SUBJECT_IDS.length], ...extra(i) })]));
const ready = page => page.locator('.snap .c[data-id]').first().waitFor({ timeout: 5000 });
const frames = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
const jumpTo = async (page, i) => { await page.evaluate(i => { const s = document.querySelector('.snap'); s.scrollTop = s.children[i].offsetTop; }, i); await frames(page); };
const drawn = page => page.evaluate(() => [...document.querySelector('.snap').children].flatMap((el, i) => (el.querySelector('.world')?.children.length ? [i] : [])));
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

test('every drawing renders in the feed: 47 subject drawings and the 12 backdrops', async () => {
  const meta = topicMeta({ id: 'negotiation' });
  const general = new Map();
  for (let k = 0; general.size < GENERAL_IDS.length; k++) { const id = `negotiation-20261226${String(900000 + k)}-00`, d = resolveArt({ id }, meta).d; if (!general.has(d)) general.set(d, id); }
  const docs = [...SUBJECT_IDS.map((d, i) => [idOf(i), cardDoc(i, { drawing: d })]), ...[...general.values()].map((id, j) => [id, cardDoc(100 + j, { drawing: 'none' })])];
  const { page, errors, close } = await openApp({ seed: seedOf(docs) });
  await ready(page);
  const result = await page.evaluate(async () => {
    const s = document.querySelector('.snap'), out = { blank: [], ds: [] };
    for (const el of s.querySelectorAll('.c[data-id]')) {
      s.scrollTop = el.offsetTop;
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      out.ds.push(el.dataset.d);
      if (!el.querySelector('.world').children.length) out.blank.push(el.dataset.d);
    }
    return out;
  });
  assert.deepEqual(result.blank, []);
  assert.deepEqual([...new Set(result.ds)].sort(), MENU.map(m => m.id).sort());
  assert.deepEqual(errors, []);
  await close();
});

test('art is drawn only near the screen', async () => {
  const { page, close } = await openApp({ seed: many(20), viewport: { width: 390, height: 844 } });
  await ready(page); await frames(page);
  assert.deepEqual(await drawn(page), [0, 1, 2]);
  await jumpTo(page, 10);
  assert.deepEqual(await drawn(page), range(8, 12));
  await close();
});

test('an old card without a drawing gets a general backdrop', async () => {
  const { drawing, ...old } = cardDoc(0, {});
  const { page, close } = await openApp({ seed: seedOf([[idOf(0), old]]) });
  await ready(page); await frames(page);
  const el = page.locator('.snap .c[data-id]').first();
  assert.ok(GENERAL_IDS.includes(await el.getAttribute('data-d')));
  assert.ok(await el.locator('.world > *').count() > 0);
  await close();
});

test('Review Focus 1: markup in the big word stays text, also inside a stamp drawing', async () => {
  const bad = '<img src=x onerror=1>';
  const { page, errors, close } = await openApp({ seed: seedOf([[idOf(0), cardDoc(0, { drawing: 'stamp', big: bad })], [idOf(1), cardDoc(1, { drawing: 'letter', big: bad })]]) });
  await ready(page); await frames(page);
  assert.ok(await page.locator('.snap .c[data-d=stamp] .world > *').count() > 0, 'the stamp is drawn');
  assert.equal(await page.locator('.snap img').count(), 0);
  assert.equal(await page.locator('.snap .c[data-id] .big').first().textContent(), bad);
  assert.deepEqual(errors, []);
  await close();
});

test('Review Focus 3: on a small screen the big word fits and the hook stops at 3 lines', async () => {
  const hook = 'This hook is long on purpose. It runs past three lines on a small phone, so the card has to cut it. The rest is in the deep dive.';
  const { page, close } = await openApp({ seed: seedOf([[idOf(0), cardDoc(0, { drawing: 'stacks', big: '50/30/20', hook })]]), viewport: { width: 375, height: 667 } });
  await ready(page);
  const m = await page.locator('.snap .c[data-id]').first().evaluate(el => {
    const big = el.querySelector('.big'), h = el.querySelector('.hook');
    return { fits: big.scrollWidth <= big.clientWidth, size: getComputedStyle(big).fontSize, clamp: getComputedStyle(h).webkitLineClamp, title: getComputedStyle(el.querySelector('h2')).fontSize };
  });
  assert.ok(m.fits, 'big word fits'); assert.equal(m.clamp, '3'); assert.equal(m.size, '39.6px'); assert.equal(m.title, '24px');
  await close();
});

test('on a tall screen the big word is full size and the hook is whole', async () => {
  const { page, close } = await openApp({ seed: seedOf([[idOf(0), cardDoc(0, { drawing: 'stacks', big: '50/30/20' })]]), viewport: { width: 390, height: 844 } });
  await ready(page);
  const m = await page.locator('.snap .c[data-id]').first().evaluate(el => ({ size: getComputedStyle(el.querySelector('.big')).fontSize, clamp: getComputedStyle(el.querySelector('.hook')).webkitLineClamp }));
  assert.equal(m.size, '60px'); assert.equal(m.clamp, 'none');
  await close();
});

test('Review Focus 4: a jump far down, then a new card at the end, keeps art near the screen', async () => {
  const { page, write, close } = await openApp({ seed: many(60), viewport: { width: 390, height: 844 } });
  await ready(page); await frames(page);
  await jumpTo(page, 40);
  assert.deepEqual(await drawn(page), range(38, 42));
  await jumpTo(page, 59);
  await write(`cards/${idOf(60)}`, cardDoc(60, { drawing: 'tokens', createdAt: '2026-12-26T02:00:00.000Z' }));
  await page.locator(`.snap .c[data-id="${idOf(60)}"]`).waitFor({ timeout: 3000 });
  await frames(page);
  const d = await drawn(page);
  assert.ok(d.length <= 5, `drawn ${d}`);
  assert.ok(await page.locator(`.snap .c[data-id="${idOf(60)}"] .world > *`).count() > 0, 'the new card has art');
  await close();
});

test('the unread pill and the settings button are frosted glass, like the card buttons', async () => {
  const { page, close } = await openApp({ seed: many(2) });
  await ready(page);
  for (const sel of ['.fhead .pill', '.fhead .gear', '.snap .c[data-id] .rail .ic', '.snap .c[data-id] .chip']) {
    const f = await page.locator(sel).first().evaluate(el => getComputedStyle(el).backdropFilter || getComputedStyle(el).webkitBackdropFilter);
    assert.match(f, /blur\(20px\)/, sel);
  }
  await close();
});
