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
