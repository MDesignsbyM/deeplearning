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
// Drawings off screen wait for the scroll to settle (feed-scroll.js), then draw one per frame.
const settle = async page => { await page.waitForTimeout(400); await frames(page); };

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
  await jumpTo(page, 10); await settle(page);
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

test('while the feed scrolls, the card on screen and the next one draw at once and the others wait, then draw one per frame', async () => {
  const { page, close } = await openApp({ seed: many(20), viewport: { width: 390, height: 844 } });
  await ready(page); await frames(page);
  await page.evaluate(() => {
    window.__tick = 0; window.__fills = [];
    const tick = () => { window.__tick++; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
    new MutationObserver(list => { for (const m of list) if (m.target.classList?.contains('world') && m.target.children.length) window.__fills.push(window.__tick); })
      .observe(document.querySelector('.snap'), { childList: true, subtree: true });
  });
  await jumpTo(page, 10);
  assert.deepEqual(await drawn(page), [10, 11], 'going down, the card ahead draws with the one on screen');
  await settle(page);
  assert.deepEqual(await drawn(page), range(8, 12));
  const fills = await page.evaluate(() => window.__fills);
  assert.equal(fills.length, 5, `fills ${fills}`);
  assert.equal(fills[0], fills[1], `the card on screen and the next one draw in the same frame: ${fills}`);
  assert.equal(new Set(fills.slice(2)).size, 3, `the three waiting drawings share a frame: ${fills}`);
  await close();
});

test('Review Focus 4: a jump far down, then a new card at the end, keeps art near the screen', async () => {
  const { page, write, close } = await openApp({ seed: many(60), viewport: { width: 390, height: 844 } });
  await ready(page); await frames(page);
  await jumpTo(page, 40); await settle(page);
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

// Task 4: motion on the card on screen only.
const digitsFirst = n => many(n, i => (i === 0 ? { drawing: 'digits' } : {}));
const liveIndex = page => page.evaluate(() => [...document.querySelector('.snap').children].flatMap((el, i) => (el.classList.contains('live') ? [i] : [])));
const sleep = ms => new Promise(r => setTimeout(r, ms));

test('only the card on screen is live, and live follows the scroll', async () => {
  const { page, close } = await openApp({ seed: many(5), viewport: { width: 390, height: 844 } });
  await ready(page); await sleep(200);
  assert.deepEqual(await liveIndex(page), [0]);
  await jumpTo(page, 1); await sleep(200);
  assert.deepEqual(await liveIndex(page), [1]);
  await close();
});

test('the drawing on screen moves from one loop, which pauses behind the deep dive', async () => {
  const { page, close } = await openApp({ seed: digitsFirst(3), testHooks: { countFrames: true }, viewport: { width: 390, height: 844 } });
  await ready(page); await sleep(200);
  const world = page.locator('.snap .c[data-id]').first().locator('.world');
  const before = await world.innerHTML();
  const f0 = await page.evaluate(() => window.__artFrames || 0);
  await sleep(600);
  assert.ok(await page.evaluate(() => window.__artFrames || 0) > f0 + 5, 'frames advance');
  assert.notEqual(await world.innerHTML(), before, 'the digits change');
  await page.locator('.snap .c[data-id] h2').first().click();
  await page.locator('.sheet.on').waitFor({ timeout: 2000 }); await sleep(100);
  const held = await page.evaluate(() => window.__artFrames);
  await sleep(500);
  assert.equal(await page.evaluate(() => window.__artFrames), held, 'no frames while the sheet is open');
  await page.locator('.shclose').click(); await sleep(300);
  assert.ok(await page.evaluate(() => window.__artFrames) > held, 'frames resume after the sheet closes');
  await close();
});

test('Reduce Motion: drawings stay still, nothing animates, no parallax', async () => {
  const { page, close } = await openApp({ seed: digitsFirst(3), reducedMotion: 'reduce', testHooks: { countFrames: true }, viewport: { width: 390, height: 844 } });
  await ready(page); await sleep(200);
  const world = page.locator('.snap .c[data-id]').first().locator('.world');
  const before = await world.innerHTML();
  await sleep(800);
  assert.equal(await world.innerHTML(), before);
  assert.equal(await page.evaluate(() => window.__artFrames || 0), 0, 'no loop');
  assert.equal(await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length), 0);
  await page.evaluate(() => { document.querySelector('.snap').scrollTop = 300; }); await frames(page);
  assert.deepEqual(await page.locator('.snap .c[data-id] .body .big').evaluateAll(els => [...new Set(els.map(e => getComputedStyle(e).transform))]), ['none']);
  await close();
});

test('parallax: the big word and the drawing slide at different speeds while scrolling', async () => {
  const { page, close } = await openApp({ seed: many(3), viewport: { width: 390, height: 844 } });
  await ready(page); await frames(page);
  const shifts = i => page.locator('.snap .c[data-id]').nth(i).evaluate(el => [el.querySelector('.big').style.transform, el.querySelector('.world').style.transform]);
  // At rest: the card on screen is not shifted; the next one (one screen down, 844px) is.
  assert.deepEqual(await shifts(0), ['translate3d(0px, 0px, 0px)', 'translate3d(0px, 0px, 0px)']);
  assert.deepEqual(await shifts(1), ['translate3d(0px, 253.2px, 0px)', 'translate3d(0px, 101.3px, 0px)']);
  // Mid-scroll (snapping off so the position holds): 633px away.
  await page.evaluate(() => { const s = document.querySelector('.snap'); s.style.scrollSnapType = 'none'; s.scrollTop = 211; }); await frames(page);
  assert.deepEqual(await shifts(1), ['translate3d(0px, 189.9px, 0px)', 'translate3d(0px, 76px, 0px)']);
  await close();
});

test('the end card shows the moon and stars, and its stars twinkle only on screen', async () => {
  const { page, close } = await openApp({ seed: many(1), viewport: { width: 390, height: 844 } });
  await ready(page);
  const end = page.locator('.snap .c.end');
  assert.ok(await end.locator('.world svg circle').count() >= 9, 'moon and stars');
  await jumpTo(page, 1); await sleep(200);
  assert.ok(await end.evaluate(el => el.classList.contains('live')));
  assert.equal(await end.locator('h2').textContent(), "You're all caught up");
  await close();
});

test('a drawing cleared far away and drawn again still moves when back on screen', async () => {
  const { page, close } = await openApp({ seed: digitsFirst(8), viewport: { width: 390, height: 844 } });
  await ready(page); await sleep(300);
  await jumpTo(page, 6); await sleep(200);
  assert.ok(!(await drawn(page)).includes(0), 'card 0 art cleared');
  await jumpTo(page, 0); await sleep(200);
  const world = page.locator('.snap .c[data-id]').first().locator('.world');
  const before = await world.innerHTML();
  await sleep(600);
  assert.notEqual(await world.innerHTML(), before, 'the digits change after the redraw');
  await close();
});

test('drawings use plain SVG defaults, not the icon style (no stray outlines, shapes filled)', async () => {
  const { page, close } = await openApp({ seed: many(1), viewport: { width: 390, height: 844 } });
  await ready(page); await frames(page);
  for (const sel of ['.snap .c[data-id] .world > svg', '.snap .c.end .world > svg', '.snap .c.end .world circle:not(.an)']) {
    const st = await page.locator(sel).first().evaluate(el => { const c = getComputedStyle(el); return [c.fill, c.stroke, c.strokeWidth]; });
    assert.equal(st[1], 'none', `${sel} stroke`);
    if (sel.endsWith('svg')) assert.deepEqual(st, ['rgb(0, 0, 0)', 'none', '1px'], sel);
  }
  await close();
});

test('the unread pill and settings button stay readable over a yellow card (dark frosted glass)', async () => {
  assert.equal(topicMeta({ id: 'business-rules' }).ink, '#000', 'Business rules cards are yellow with dark ink');
  const seed = { 'settings/main': SETTINGS, 'topics/business-rules': { ...TOPIC, name: 'Business rules' },
    [`cards/business-rules-20261226000000-00`]: cardDoc(0, { topicId: 'business-rules', drawing: 'timeline' }) };
  const { page, close } = await openApp({ seed });
  await ready(page);
  for (const sel of ['.fhead .pill', '.fhead .gear']) assert.equal(await page.locator(sel).evaluate(el => getComputedStyle(el).backgroundColor), 'rgba(0, 0, 0, 0.5)', sel);
  await close();
});

test('the shade under the card text shows (it is not the deep dive backdrop)', async () => {
  const { page, close } = await openApp({ seed: many(1) });
  await ready(page);
  const st = await page.locator('.snap .c[data-id] > .cshade').evaluate(el => { const c = getComputedStyle(el); return [c.opacity, c.visibility, c.zIndex]; });
  assert.deepEqual(st, ['1', 'visible', 'auto']);
  await close();
});

test('on a yellow card, the digits and the lit token are dark or red, not pale or mint', async () => {
  const seed = { 'settings/main': { feedMode: 'scroll', pileTarget: 120, nightlyCap: 30, pausedUntil: null, onboarded: true, taskUrl: null, timeZone: 'Asia/Jerusalem' },
    'topics/business-rules': { name: 'Business rules', category: 'culture', rank: 1, custom: false, addedAt: '2026-12-24T20:00:00.000Z', likedAt: [], lessAt: [] } };
  ['digits', 'tokens'].forEach((d, i) => { seed[`cards/business-rules-2026122601000${i}-00`] = { topicId: 'business-rules', big: '12', drawing: d, minutes: 3, title: 'T', hook: 'H', angle: 'a' + i, createdAt: `2026-12-26T01:00:0${i}.000Z`, runId: 'r', seen: false }; });
  const { page, close } = await openApp({ seed });
  await page.locator('.snap .c[data-d=digits] .world .dg').first().waitFor({ timeout: 5000 });
  const fills = await page.evaluate(() => {
    const f = sel => { const el = document.querySelector(sel); return el && getComputedStyle(el).fill; };
    const tok = document.querySelector('.snap .c[data-d=tokens] .world .tok');
    tok?.classList.add('on');
    return { dg: f('.snap .c[data-d=digits] .dg:not(.hi)'), tok: tok && getComputedStyle(tok.querySelector('rect')).fill };
  });
  assert.equal(fills.dg, 'rgb(20, 20, 20)');
  assert.equal(fills.tok, 'rgb(201, 58, 34)');
  await close();
});

// On short screens (the Claude app's viewer on a phone is about 390×664) the drawing lifts so it never touches the big word.
test('on short screens, no drawing touches the big word', async () => {
  const cards = [['personal-finance', 'stacks', '50/30/20'], ['business-rules', 'timeline', '1974'], ['artificial-intelligence', 'tokens', '¾'], ['science', 'molecule', 'C₆H₆'], ['history', 'stamp', 'Middle'], ['economics', 'growth', '2%']];
  const seed = { 'settings/main': { feedMode: 'scroll', pileTarget: 120, nightlyCap: 30, pausedUntil: null, onboarded: true, taskUrl: null, timeZone: 'Asia/Jerusalem' } };
  cards.forEach(([t, d, big], i) => {
    seed[`topics/${t}`] = { name: t, rank: i + 1, custom: false, addedAt: '2026-12-24T20:00:00.000Z', likedAt: [], lessAt: [] };
    seed[`cards/${t}-20261226010000-0${i}`] = { topicId: t, big, drawing: d, minutes: 3, angle: 'a' + i, createdAt: `2026-12-26T01:00:0${i}.000Z`, runId: 'r', seen: false,
      title: 'A title long enough to run onto three lines on a small phone screen', hook: 'A hook long enough to fill the three lines it is allowed on a short screen, and then some more words so it clamps.' };
  });
  for (const viewport of [{ width: 375, height: 667 }, { width: 390, height: 664 }, { width: 430, height: 700 }]) {
    const { page, close } = await openApp({ seed, viewport, reducedMotion: 'reduce' });
    const all = page.locator('.snap .c[data-id]');
    await all.first().waitFor({ timeout: 5000 });
    for (let i = 0; i < cards.length; i++) {
      await page.evaluate(k => { const s = document.querySelector('.snap'); s.scrollTop = k * s.clientHeight; }, i);
      await page.waitForFunction(k => document.querySelectorAll('.snap .c[data-id]')[k].querySelector('.world svg'), i);
      const hit = await all.nth(i).evaluate(card => {
        // The big word's line box: with its tight line height, letters start at or below its top.
        const big = card.querySelector('.big').getBoundingClientRect(), c = card.getBoundingClientRect();
        const skip = 'defs,clipPath,mask,pattern,filter,linearGradient,radialGradient,symbol,marker';
        let low = -Infinity;
        for (const el of card.querySelectorAll('.world svg :is(path,circle,ellipse,rect,line,polyline,polygon,text,use,image)')) {
          if (el.closest(skip)) continue;
          const r = el.getBoundingClientRect();
          if (!r.width && !r.height) continue;
          if (r.width > c.width * .9 && (r.height > c.height * .4 || r.height < 1)) continue; // full-card backgrounds and grid rules
          if (r.right > big.left && r.left < big.right && r.top < big.bottom) low = Math.max(low, r.bottom);
        }
        return { d: card.dataset.d, gap: Math.round(big.top - low) };
      });
      assert.ok(hit.gap >= 8, `${viewport.width}×${viewport.height} ${hit.d}: drawing ends ${-hit.gap}px below the big word's top`);
    }
    await close();
  }
});

// Final review, finding 1: the loop stopped behind the deep dive, but CSS-animated drawings kept turning.
test('drawings animated by CSS also pause behind the deep dive', async () => {
  const { page, close } = await openApp({ seed: many(3, i => (i === 0 ? { drawing: 'gears' } : {})), viewport: { width: 390, height: 844 } });
  await ready(page); await sleep(300);
  const running = () => page.evaluate(() => document.getAnimations().filter(a => a instanceof CSSAnimation && a.playState === 'running' && a.effect?.target?.closest?.('.snap')).length);
  assert.ok(await running() > 0, 'the gears turn');
  await page.locator('.snap .c[data-id] h2').first().click();
  await page.locator('.sheet.on').waitFor({ timeout: 2000 }); await sleep(300);
  assert.equal(await running(), 0, 'nothing turns behind the sheet');
  await page.locator('.shclose').click(); await sleep(300);
  assert.ok(await running() > 0, 'the gears turn again after the sheet closes');
  await close();
});

// Final review, finding 4: a drawing changed in storage (a retag) while the feed is open.
test('a card whose drawing changes while the feed is open takes the new drawing, with no error', async () => {
  const { page, close, write } = await openApp({ seed: many(8, i => (i === 0 ? { drawing: 'signal' } : {})), viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await ready(page); await sleep(300);
  await write(`cards/${idOf(0)}`, cardDoc(0, { drawing: 'flow' })); await sleep(300);
  await jumpTo(page, 7); await settle(page);
  await jumpTo(page, 0); await settle(page); await sleep(400);
  assert.equal(await page.locator(`.snap .c[data-id="${idOf(0)}"]`).getAttribute('data-d'), 'flow');
  assert.deepEqual(errors, []);
  await close();
});

// Small issues after the final review: the big word wrapped anywhere, so "fits" could never fail, and MOMENTUM broke mid-word.
const bigLine = el => {
  const b = el.querySelector('.big'), fs = parseFloat(getComputedStyle(b).fontSize), lh = parseFloat(getComputedStyle(b).lineHeight) || fs;
  return { lines: Math.round(b.getBoundingClientRect().height / lh), inside: b.scrollWidth <= b.clientWidth + 1 };
};
test('a long big word stays on one line and inside the card, in the feed and the deep dive', async () => {
  for (const viewport of [{ width: 375, height: 667 }, { width: 390, height: 844 }]) {
    const { page, close } = await openApp({ seed: many(3, () => ({ big: 'MOMENTUM' })), viewport });
    await ready(page); await sleep(300);
    assert.deepEqual(await page.locator('.snap .c[data-id]').first().evaluate(bigLine), { lines: 1, inside: true }, `feed ${viewport.width}×${viewport.height}`);
    // The letters stop before the button column (More, Save, Less), as the title and hook do.
    const clear = await page.locator('.snap .c[data-id]').first().evaluate(el => {
      const r = document.createRange(); r.selectNodeContents(el.querySelector('.big'));
      return { text: Math.round(r.getBoundingClientRect().right), rail: Math.round(el.querySelector('.rail button').getBoundingClientRect().left) };
    });
    assert.ok(clear.text <= clear.rail, `big word ends at ${clear.text}px, buttons start at ${clear.rail}px (${viewport.width}×${viewport.height})`);
    await page.locator('.snap .c[data-id] h2').first().click();
    await page.locator('.sheet.on').waitFor({ timeout: 2000 }); await sleep(400);
    assert.deepEqual(await page.locator('.sheet.on .hero').evaluate(bigLine), { lines: 1, inside: true }, `deep dive ${viewport.width}×${viewport.height}`);
    await close();
  }
});

// Small issues after the final review: while flicking, the card ahead waited for the scroll to settle and showed blank.
test('while flicking, the next card in the scroll direction is drawn at once, before the scroll settles', async () => {
  const { page, close } = await openApp({ seed: many(12), viewport: { width: 390, height: 844 } });
  await ready(page); await settle(page);
  await jumpTo(page, 3);
  const down = await drawn(page);
  assert.ok(down.includes(3) && down.includes(4), `down: drawn ${down}`);
  await settle(page);
  await jumpTo(page, 9); await settle(page);
  await jumpTo(page, 6);
  const up = await drawn(page);
  assert.ok(up.includes(6) && up.includes(5), `up: drawn ${up}`);
  await close();
});

// Small issues after the final review: after a rotation the deep dive kept its old scale and parallax its old offsets.
test('after the screen changes size, the deep dive hero and the feed parallax follow it', async () => {
  const { page, close } = await openApp({ seed: many(4), viewport: { width: 390, height: 844 } });
  await ready(page); await settle(page);
  const shift = () => page.locator('.snap').evaluate(s => new DOMMatrix(getComputedStyle(s.children[1].querySelector('.world')).transform).m42);
  const before = await shift();
  await page.setViewportSize({ width: 390, height: 600 }); await settle(page);
  const after = await shift();
  assert.ok(before > 0 && Math.abs(after / before - 600 / 844) < 0.03, `parallax ${before} -> ${after}`);
  await page.locator('.snap .c[data-id] h2').first().click();
  await page.locator('.sheet.on').waitFor({ timeout: 2000 }); await sleep(400);
  await page.setViewportSize({ width: 430, height: 800 }); await settle(page);
  const hk = await page.locator('.sheet.on .hart').evaluate(h => ({ hk: parseFloat(h.style.getPropertyValue('--hk')), want: h.clientWidth / 390 }));
  assert.ok(Math.abs(hk.hk - hk.want) < 0.002, `hero scale ${hk.hk}, width wants ${hk.want}`);
  await close();
});

// Fitting the big word inside the size watcher raised "ResizeObserver loop" errors while scrolling.
test('fitting long big words while scrolling raises no resize-loop error', async () => {
  const { page, close } = await openApp({ seed: many(6, () => ({ big: 'MOMENTUM' })), viewport: { width: 390, height: 844 } });
  await ready(page);
  await page.evaluate(() => { window.__errs = []; addEventListener('error', e => window.__errs.push(e.message)); });
  for (const i of [1, 2, 3]) { await jumpTo(page, i); await sleep(250); }
  assert.deepEqual(await page.evaluate(() => window.__errs), []);
  await close();
});
