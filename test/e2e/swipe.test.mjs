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
