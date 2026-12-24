import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { openApp, shutdown, fixture } from './helpers.mjs';

after(shutdown);
const C1 = 'negotiation-20261225010000-00', C2 = 'economics-20261225010100-00', C3 = 'negotiation-20261225010200-00';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ready = page => page.locator('.snap .c[data-id]').first().waitFor({ timeout: 5000 });
const card = (page, id) => page.locator(`.snap .c[data-id="${id}"]`);
const topId = page => page.evaluate(() => {
  const s = document.querySelector('.snap');
  const idx = Math.round(s.scrollTop / s.clientHeight);
  return s.children[idx]?.dataset.id ?? null;
});
const scrollToIndex = (page, i) => page.evaluate(i => { const s = document.querySelector('.snap'); s.scrollTop = s.clientHeight * i; }, i);
async function until(fn, ms = 3000) {
  const end = Date.now() + ms;
  for (;;) { const v = await fn(); if (v || Date.now() > end) return v; await sleep(50); }
}

test('cards follow buildFeed order and the pill counts unread', async () => {
  const { page, errors, close } = await openApp({ seed: fixture('seed-basic') });
  await ready(page);
  assert.deepEqual(await page.locator('.snap .c[data-id]').evaluateAll(els => els.map(e => e.dataset.id)), [C1, C2, C3]);
  assert.equal(await page.locator('.pill').textContent(), '3 unread');
  assert.deepEqual(errors, []);
  await close();
});

test('tap opens the deep dive with sections and sources', async () => {
  const { page, close } = await openApp({ seed: fixture('seed-basic') });
  await ready(page);
  await card(page, C1).locator('h2').click();
  await page.locator('.sheet.on').waitFor({ timeout: 2000 });
  for (const h of ['What anchoring is', 'The evidence', 'How to use it']) await page.locator('.shbody h3', { hasText: h }).waitFor({ timeout: 2000 });
  assert.equal(await page.locator('.shbody .src a').count(), 2);
  for (const name of ['Save', 'Research more on this tonight', 'Less']) assert.equal(await page.locator('.shbody').getByRole('button', { name, exact: true }).count(), 1, name);
  await close();
});

test('double tap likes without opening the sheet', async () => {
  const { page, dump, close } = await openApp({ seed: fixture('seed-basic') });
  await ready(page);
  await card(page, C1).locator('h2').dblclick();
  const db = await until(async () => { const d = await dump(); return d[`requests/req-${C1}`] && d; });
  assert.equal(db[`cards/${C1}`].reaction, 'like');
  assert.equal(db[`requests/req-${C1}`].done, false);
  assert.equal(db[`cards/${C1}`].inReview, true);
  assert.equal(db['topics/negotiation'].likedAt.length, 1);
  await sleep(400);
  assert.equal(await page.locator('.sheet.on').count(), 0);
  await close();
});

test('rail Save toggles, Less marks less and moves on', async () => {
  const { page, dump, close } = await openApp({ seed: fixture('seed-basic') });
  await ready(page);
  const save = card(page, C1).locator('[data-act=save]');
  await save.click();
  assert.ok(await until(async () => (await dump())[`cards/${C1}`].saved === true));
  assert.equal(await save.getAttribute('aria-pressed'), 'true');
  await save.click();
  assert.ok(await until(async () => (await dump())[`cards/${C1}`].saved === false));
  await card(page, C1).locator('[data-act=less]').click();
  assert.ok(await until(async () => (await dump())[`cards/${C1}`].reaction === 'less'));
  assert.equal(await until(async () => (await topId(page)) === C2 && C2), C2);
  await close();
});

test('a card counts as seen after 1.5 s', async () => {
  const { page, dump, close } = await openApp({ seed: fixture('seed-basic') });
  await ready(page);
  await sleep(1700);
  const db = await dump();
  assert.equal(db[`cards/${C1}`].seen, true);
  assert.equal(db[`cards/${C2}`].seen, false);
  assert.equal(await page.locator('.pill').textContent(), '2 unread');
  await close();
});

test('Review Focus 1: snapshots do not move the feed', async () => {
  const { page, write, close } = await openApp({ seed: fixture('seed-basic') });
  await ready(page);
  await scrollToIndex(page, 2);
  await sleep(300);
  const before = { id: await topId(page), top: await page.evaluate(() => document.querySelector('.snap').scrollTop) };
  assert.equal(before.id, C3);
  const fresh = { ...fixture('seed-basic')[`cards/${C2}`], title: 'A card that arrived while reading', createdAt: '2026-12-25T02:00:00.000Z' };
  await write('cards/economics-20261225020000-00', fresh);
  await sleep(500);
  assert.equal(await topId(page), before.id);
  assert.equal(await page.evaluate(() => document.querySelector('.snap').scrollTop), before.top);
  const ids = await page.locator('.snap .c').evaluateAll(els => els.map(e => e.dataset.id || 'end'));
  assert.deepEqual(ids, [C1, C2, C3, 'economics-20261225020000-00', 'end']);
  await close();
});

test('Review Focus 4: hostile content is text, bad links are not links, missing deep doc is handled', async () => {
  const { page, errors, close } = await openApp({ seed: fixture('seed-hostile') });
  await ready(page);
  assert.equal(await page.locator('.snap img, .snap script, .snap b').count(), 0);
  await card(page, 'negotiation-20261225010000-00').locator('h2').click();
  await page.locator('.shbody .src li').nth(1).waitFor({ timeout: 2000 });
  assert.equal(await page.locator('.shbody a').count(), 1);
  assert.equal(await page.locator('.shbody img').count(), 0);
  assert.equal(await page.evaluate(() => window.__pwn), undefined);
  await page.locator('.shclose').click();
  await scrollToIndex(page, 1);
  await sleep(300);
  await card(page, 'negotiation-20261225010100-00').locator('h2').click();
  await page.getByText("Details aren't available for this card.").waitFor({ timeout: 3000 });
  assert.deepEqual(errors, []);
  await close();
});

test('end card offers Research now', async () => {
  const { page, close } = await openApp({ seed: fixture('seed-basic') });
  await ready(page);
  await scrollToIndex(page, 3);
  await page.getByText("You're all caught up").waitFor({ timeout: 2000 });
  assert.equal(await page.locator('.c.end a').getAttribute('href'), 'https://claude.ai/code/routines/trig_example');
  await close();
});

test('no cards at all: the end card says the first cards arrive tonight', async () => {
  const seed = Object.fromEntries(Object.entries(fixture('seed-basic')).filter(([p]) => !p.startsWith('cards/')));
  const { page, close } = await openApp({ seed });
  await page.getByText('Your first cards arrive tonight.').waitFor({ timeout: 4000 });
  assert.equal(await page.locator('.pill').textContent(), 'All read');
  await close();
});

test('Review Focus 5: removing a topic takes its unread cards out without moving the feed', async () => {
  const { page, close } = await openApp({ seed: fixture('seed-basic') });
  await ready(page);
  await scrollToIndex(page, 2);
  await sleep(300);
  assert.equal(await topId(page), C3);
  await page.evaluate(() => window.__fakeDb.doc('topics/economics').delete());
  await until(async () => (await card(page, C2).count()) === 0);
  assert.equal(await card(page, C2).count(), 0);
  assert.equal(await topId(page), C3);
  assert.equal(await page.locator('.pill').textContent(), '2 unread');
  await close();
});

// Owner request 2026-12-24: cards read in the last 48 hours stay in the feed, above the unread ones.
function historySeed() {
  const s = fixture('seed-basic'), ago = h => new Date(Date.now() - h * 3600e3).toISOString();
  Object.assign(s[`cards/${C2}`], { seen: true, seenAt: ago(2), lastShownAt: ago(2) });
  Object.assign(s[`cards/${C3}`], { seen: true, seenAt: ago(1), lastShownAt: ago(1), reaction: 'less' });
  return s;
}

test('read cards stay above, Less ones included, and the feed opens at the first unread', async () => {
  const { page, errors, close } = await openApp({ seed: historySeed() });
  await ready(page);
  assert.deepEqual(await page.locator('.snap .c[data-id]').evaluateAll(els => els.map(e => [e.dataset.id, e.dataset.kind])), [[C2, 'read'], [C3, 'read'], [C1, 'fresh']]);
  assert.equal(await until(async () => (await topId(page)) === C1 && C1), C1);
  assert.match(await card(page, C2).locator('.chip').textContent(), /^Read · /);
  assert.equal(await page.locator('.pill').textContent(), '1 unread');
  assert.deepEqual(errors, []);
  await close();
});

test('a card read, then a trip to settings, is still there above the next card', async () => {
  const { page, close } = await openApp({ seed: fixture('seed-basic') });
  await ready(page);
  await sleep(1800);
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.locator('#sett').waitFor({ timeout: 2000 });
  await page.getByRole('button', { name: 'Cards', exact: true }).click();
  await ready(page);
  assert.deepEqual(await page.locator('.snap .c[data-id]').evaluateAll(els => els.map(e => [e.dataset.id, e.dataset.kind])), [[C1, 'read'], [C3, 'fresh'], [C2, 'fresh']]);
  assert.equal(await until(async () => (await topId(page)) === C3 && C3), C3);
  await close();
});

test('a deep-dive section with paragraphs shows each as its own paragraph (final review)', async () => {
  const s = fixture('seed-basic');
  s[`deep/${C1}`].sections[0].body = 'First paragraph.\n\nSecond paragraph.\nThird line, own paragraph.';
  const { page, close } = await openApp({ seed: s });
  await ready(page);
  await card(page, C1).locator('h2').click();
  await page.locator('.shbody h3', { hasText: 'What anchoring is' }).waitFor({ timeout: 2000 });
  const paras = await page.locator('.shbody h3', { hasText: 'What anchoring is' }).evaluate(h => {
    const out = []; for (let el = h.nextElementSibling; el && el.tagName === 'P'; el = el.nextElementSibling) out.push(el.textContent);
    return out;
  });
  assert.deepEqual(paras, ['First paragraph.', 'Second paragraph.', 'Third line, own paragraph.']);
  await close();
});

// Final review: cards that arrive while the page sits in the background append topic by topic.
test('coming back after a long absence rebuilds the feed: read cards above, new cards mixed by topic', async () => {
  const { page, write, close } = await openApp({ seed: fixture('seed-basic'), testHooks: { awayMs: 0 } });
  await ready(page);
  await sleep(1800);
  const setVis = v => page.evaluate(v => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v });
    document.dispatchEvent(new Event('visibilitychange'));
  }, v);
  await setVis('hidden');
  const base = fixture('seed-basic')[`cards/${C2}`];
  const n1 = 'negotiation-20261225020000-00', n2 = 'negotiation-20261225020001-00';
  await write(`cards/${n1}`, { ...base, topicId: 'negotiation', title: 'New one', createdAt: '2026-12-25T02:00:00.000Z' });
  await write(`cards/${n2}`, { ...base, topicId: 'negotiation', title: 'New two', createdAt: '2026-12-25T02:00:01.000Z' });
  await until(async () => (await card(page, n2).count()) === 1);
  await setVis('visible');
  const ids = () => page.locator('.snap .c[data-id]').evaluateAll(els => els.map(e => [e.dataset.id, e.dataset.kind]));
  const order = await until(async () => { const r = await ids(); return r[0]?.[1] === 'read' && r; });
  assert.deepEqual(order, [[C1, 'read'], [C3, 'fresh'], [C2, 'fresh'], [n1, 'fresh'], [n2, 'fresh']]);
  assert.equal(await until(async () => (await topId(page)) === C3 && C3), C3);
  await close();
});
