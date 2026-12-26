// Scroll speed check for the feed: node dev/perf.mjs
// Opens the feed on the Claude-app phone size with the CPU slowed 4×, scrolls through 20 cards one at a
// time, then rests on a card with moving art. It prints the gaps between painted frames and how often the
// art's motion loop ran against the browser's own frames.
// Pass marks:
//   - 95% of frame gaps fit one 60 Hz frame (18 ms or less; frames come at 16.7 ms, so a longer gap is a
//     dropped frame);
//   - no frame takes over 50 ms while the feed moves. Frames over 50 ms after a card settles (drawing a busy
//     card two ahead) are counted and printed, not failed: the card on screen stays still meanwhile;
//   - at most one motion loop: the loop runs no more often than the browser paints.
// Exits 1 when a mark is missed.
import { openApp, shutdown } from '../test/e2e/helpers.mjs';

const FRAME_OK_MS = 18, LONG_MS = 50, CARDS = 20;
const TOPICS = ['artificial-intelligence', 'science', 'economics', 'history', 'business-rules', 'personal-finance'];
// The busiest drawings first: many shapes, filters or moving parts.
const DRAWINGS = ['digits', 'tokens', 'crowd', 'city', 'pixels', 'neurons', 'network', 'circuit', 'molecule', 'orbits',
  'stacks', 'growth', 'candles', 'map', 'ocean', 'painted', 'tree', 'gears', 'helix', 'signal', 'balance', 'cells', 'timeline', 'stamp'];

const seed = { 'settings/main': { feedMode: 'scroll', pileTarget: 120, nightlyCap: 30, pausedUntil: null, onboarded: true, taskUrl: null, timeZone: 'Asia/Jerusalem' } };
TOPICS.forEach((t, i) => { seed[`topics/${t}`] = { name: t, rank: i + 1, custom: false, addedAt: '2026-12-24T20:00:00.000Z', likedAt: [], lessAt: [] }; });
DRAWINGS.forEach((d, i) => {
  const t = TOPICS[i % TOPICS.length], n = String(i).padStart(2, '0');
  seed[`cards/${t}-202612260100${n}-00`] = { topicId: t, big: ['3', '50/30/20', '¾', '1974', 'C₆H₆', '72 h'][i % 6], drawing: d, minutes: 3, angle: 'a' + i,
    createdAt: new Date(Date.UTC(2026, 11, 26, 1, 0, i)).toISOString(), runId: 'r', seen: false,
    title: 'A card title that runs onto two lines', hook: 'A hook of one or two lines that says why the card matters.' };
});

const { page, errors, close } = await openApp({ seed, viewport: { width: 390, height: 664 }, testHooks: { countFrames: true } });
const cdp = await page.context().newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
await page.locator('.snap .c[data-id] .world > *').first().waitFor({ timeout: 10000 });
await page.waitForTimeout(800);

// Frame gaps from the browser's own frame callback, and long frames from the Long Animation Frames API.
await page.evaluate(() => {
  const w = window;
  w.__gaps = []; w.__ticks = 0; w.__long = []; w.__on = true; w.__scrolls = [];
  document.querySelector('.snap').addEventListener('scroll', () => w.__scrolls.push(performance.now()), { passive: true });
  let last = 0;
  const tick = t => { if (last) w.__gaps.push(t - last); last = t; w.__ticks++; if (w.__on) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  // A long frame counts as moving when a scroll event came during it or in the 50 ms before it.
  try {
    new PerformanceObserver(l => {
      for (const e of l.getEntries()) w.__long.push({ ms: Math.round(e.duration), moving: w.__scrolls.some(t => t >= e.startTime - 50 && t <= e.startTime + e.duration) });
    }).observe({ type: 'long-animation-frame', buffered: false });
  } catch { w.__long = null; }
});
const snap = page.locator('.snap');
const box = await snap.boundingBox();
await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
const start = await page.evaluate(() => ({ art: window.__artFrames || 0, ticks: window.__ticks }));
for (let i = 0; i < CARDS; i++) {
  await page.mouse.wheel(0, box.height);
  await page.waitForTimeout(700);
}
const scrolled = await page.evaluate(() => Math.round(document.querySelector('.snap').scrollTop / document.querySelector('.snap').clientHeight));
await page.waitForTimeout(2000); // rest on the last card: its art moves
const end = await page.evaluate(() => { window.__on = false; return { art: window.__artFrames || 0, ticks: window.__ticks, gaps: window.__gaps, long: window.__long }; });
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
await close(); await shutdown();

const gaps = end.gaps.slice(2).sort((a, b) => a - b);
const pct = q => gaps[Math.min(gaps.length - 1, Math.floor(q * gaps.length))];
const p95 = pct(0.95), worst = gaps.at(-1);
const art = end.art - start.art, ticks = end.ticks - start.ticks;
console.log(`cards scrolled: ${scrolled} of ${CARDS}`);
console.log(`frames: ${gaps.length}, gap p50 ${pct(0.5).toFixed(1)} ms, p95 ${p95.toFixed(1)} ms, worst ${worst.toFixed(1)} ms`);
const moving = end.long?.filter(f => f.moving) ?? [], resting = end.long?.filter(f => !f.moving) ?? [];
console.log(end.long ? `frames over 50 ms: ${moving.length} while moving, ${resting.length} after a card settled${resting.length ? ` (${resting.map(f => f.ms + ' ms').join(', ')})` : ''}` : 'frames over 50 ms: not measured (no Long Animation Frames API)');
console.log(`motion loop frames: ${art} against ${ticks} browser frames (${(art / Math.max(1, ticks)).toFixed(2)} per frame)`);
if (errors.length) console.log('page errors:', errors.slice(0, 5));
const fails = [
  scrolled < CARDS && `scrolled only ${scrolled} cards`,
  p95 > FRAME_OK_MS && `p95 frame gap ${p95.toFixed(1)} ms is over ${FRAME_OK_MS} ms`,
  moving.length && `${moving.length} frames took over ${LONG_MS} ms while the feed moved`,
  art > ticks + 2 && 'more than one motion loop ran',
  errors.length && 'the page logged errors',
].filter(Boolean);
console.log(fails.length ? `FAIL: ${fails.join('; ')}` : 'PASS');
process.exitCode = fails.length ? 1 : 0;
