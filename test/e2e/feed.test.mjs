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
  assert.deepEqual(await page.locator('.shbtns button').allInnerTexts(), ['More', 'Save', 'Less']);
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

// Task 6: the deep dive sheet.
function deepSeed() {
  const s = fixture('seed-basic');
  const long = 'This paragraph is long on purpose so the sheet has to scroll. '.repeat(6).trim();
  s[`deep/${C1}`] = { sections: [
    { heading: 'What anchoring is', body: `${long}\n${long}` },
    { heading: 'The evidence', body: `${long}\n${long}` },
    { heading: 'Words to know', body: 'Anchor: the first number named.\nBATNA: your best plan B.' },
  ], sources: [{ title: 'A source', url: 'https://example.com/a' }] };
  return s;
}
async function openDeep(opts = {}) {
  const app = await openApp({ seed: deepSeed(), ...opts });
  await ready(app.page);
  await card(app.page, C1).locator('h2').click();
  await app.page.locator('.sheet.on dl.gloss').waitFor({ timeout: 3000 });
  // Measure once the sheet has finished sliding up.
  await app.page.waitForFunction(() => document.querySelector('.sheet').getAnimations().length === 0, null, { timeout: 3000 });
  return app;
}

// Owner feedback after going live: the hero was a full drawing above the title, leaving little text on a phone.
test('the deep dive hero is as tall as its text plus a strip of art, with the drawing behind the text', async () => {
  const { page, errors, close } = await openDeep({ viewport: { width: 390, height: 664 } });
  const m = await page.evaluate(() => {
    const r = s => document.querySelector(s).getBoundingClientRect();
    const hero = r('.sheet .hero'), text = r('.sheet .hero .htext'), art = r('.sheet .hero .hart'), deep = r('.sheet .deep'), bar = r('.sheet .shbtns');
    return { hero: hero.height, text: text.height, artTop: art.top - hero.top, artH: art.height, textLeft: bar.top - deep.top };
  });
  assert.ok(m.hero <= m.text + 1, `hero ${m.hero} taller than its text ${m.text}`);
  assert.ok(m.hero <= 300, `hero ${m.hero}px tall`);
  assert.ok(m.artTop <= 0 && m.artH >= m.hero - 1, 'the drawing fills the hero, behind the text');
  assert.ok(m.textLeft >= 200, `only ${m.textLeft}px of reading text shows above the buttons (about 50 with the old hero)`);
  assert.deepEqual(errors, []);
  await close();
});

test('the deep dive opens on the card art, and Words to know becomes a glossary', async () => {
  const { page, errors, close } = await openDeep();
  assert.ok(await page.locator('.sheet .hero .hart .mc .c .world > *').count() > 0, 'hero art drawn');
  assert.equal(await page.locator('.sheet .hero .c.live').count(), 0, 'hero art stays still');
  assert.equal(await page.locator('.sheet .hero #shtitle').textContent(), 'The first number anchors the whole talk');
  assert.deepEqual(await page.locator('dl.gloss dt').allTextContents(), ['Anchor', 'BATNA']);
  assert.deepEqual(await page.locator('dl.gloss dd').allTextContents(), ['the first number named.', 'your best plan B.']);
  assert.equal(await page.locator('.deep h3', { hasText: 'Words to know' }).count(), 1);
  assert.deepEqual(errors, []);
  await close();
});

test('the three deep dive buttons sit in one row that stays in view while reading', async () => {
  const { page, close } = await openDeep();
  const rowIn = async () => {
    const boxes = await Promise.all([0, 1, 2].map(i => page.locator('.shbtns button').nth(i).boundingBox()));
    const vh = page.viewportSize().height;
    return { ys: [...new Set(boxes.map(b => Math.round(b.y)))].length, inView: boxes.every(b => b.y >= 0 && b.y + b.height <= vh) };
  };
  assert.ok(await page.locator('.shbody').evaluate(el => el.scrollHeight > el.clientHeight + 200), 'the sheet scrolls');
  assert.deepEqual(await rowIn(), { ys: 1, inView: true }, 'at the top');
  await page.locator('.shbody').evaluate(el => { el.scrollTop = el.scrollHeight / 2; });
  assert.deepEqual(await rowIn(), { ys: 1, inView: true }, 'mid-way');
  await page.locator('.shbody').evaluate(el => { el.scrollTop = el.scrollHeight; });
  assert.deepEqual(await rowIn(), { ys: 1, inView: true }, 'at the bottom');
  await close();
});

test('the sheet top bar is frosted and the reading scrolls under it', async () => {
  const { page, close } = await openDeep();
  assert.match(await page.locator('.shtop').evaluate(el => getComputedStyle(el).backdropFilter), /blur\(20px\)/);
  const top = await page.locator('.shtop').boundingBox(), body = await page.locator('.shbody').boundingBox();
  assert.ok(body.y < top.y + top.height, 'the reading area starts under the bar');
  await close();
});

test('deep dive buttons: More is pressed with a toast, Save turns to Saved, Less closes the sheet', async () => {
  const { page, close } = await openDeep();
  await page.locator('.shbtns [data-sheet=deeper]').click();
  assert.equal(await page.locator('.shbtns [data-sheet=deeper]').getAttribute('aria-pressed'), 'true');
  await page.locator('#toast', { hasText: 'tonight' }).waitFor({ timeout: 2000 });
  await page.locator('.shbtns [data-sheet=save]').click();
  assert.equal(await page.locator('.shbtns [data-sheet=save]').innerText(), 'Saved');
  await page.locator('.shbtns [data-sheet=less]').click();
  await until(async () => (await page.locator('.sheet.on').count()) === 0);
  assert.equal(await page.locator('.sheet.on').count(), 0);
  await close();
});

// The cards' text shade used the deep dive backdrop's class, so the sheet found a card's shade first:
// the feed behind the sheet never dimmed, and tapping above the sheet did not close it.
test('the deep dive dims the feed behind it, and tapping that dim strip closes it', async () => {
  const { page, close } = await openApp({ seed: fixture('seed-basic'), viewport: { width: 390, height: 844 } });
  await ready(page);
  await card(page, C1).locator('h2').click();
  await page.locator('.sheet.on').waitFor({ timeout: 2000 }); await sleep(400);
  const dim = await page.locator('#app > .scrim').evaluate(el => [getComputedStyle(el).opacity, getComputedStyle(el).visibility]);
  assert.deepEqual(dim, ['1', 'visible'], 'the backdrop shows');
  await page.mouse.click(195, 12);
  await sleep(400);
  assert.equal(await page.locator('.sheet.on').count(), 0, 'the sheet closed');
  await close();
});
