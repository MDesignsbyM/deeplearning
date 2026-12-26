import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { openApp, shutdown, fixture } from './helpers.mjs';

after(shutdown);
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(fn, ms = 3000) {
  const end = Date.now() + ms;
  for (;;) { const v = await fn(); if (v || Date.now() > end) return v; await sleep(50); }
}
async function onboarding(seed = {}) {
  const app = await openApp({ seed });
  await app.page.getByRole('heading', { name: 'What do you want to learn?' }).waitFor({ timeout: 5000 });
  return app;
}
const chip = (page, name) => page.locator('.chips button', { hasText: new RegExp(`^${name}$`) }).first();
const search = (page, text) => page.getByRole('searchbox', { name: 'Search topics' }).fill(text);
const ranks = (d, ids) => ids.map(id => d[`topics/${id}`]?.rank);

test('onboarding: search, pick, custom topic, continue', async () => {
  const { page, dump, errors, close } = await onboarding();
  const go = page.locator('.bfoot .primary');
  assert.equal(await go.isDisabled(), true);
  assert.equal(await go.textContent(), 'Pick at least one');
  await chip(page, 'Negotiation').click();
  assert.equal(await go.isDisabled(), false);
  await search(page, 'myco');
  assert.equal(await page.locator('.chips button').count(), 1);
  await chip(page, 'Fungi and mycology').click();
  await search(page, 'Quantum gardening');
  await page.getByRole('button', { name: /Add .Quantum gardening. as your own topic/ }).click();
  assert.equal(await go.textContent(), 'Continue with 3 topics');
  await go.click();
  const d = await until(async () => { const x = await dump(); return x['settings/main']?.onboarded && x['topics/custom-quantum-gardening'] && x; });
  assert.deepEqual(ranks(d, ['negotiation', 'fungi-and-mycology', 'custom-quantum-gardening']), [1, 2, 3]);
  assert.equal(d['topics/custom-quantum-gardening'].custom, true);
  assert.equal(d['topics/custom-quantum-gardening'].name, 'Quantum gardening');
  assert.equal(d['topics/negotiation'].custom, false);
  assert.deepEqual(errors, []);
  await close();
});

test('Review Focus 3: topics but no cards yet', async () => {
  const { page, close } = await onboarding();
  await chip(page, 'Negotiation').click();
  await page.locator('.bfoot .primary').click();
  await page.getByText('Your first cards arrive tonight.').waitFor({ timeout: 3000 });
  await close();
});

test('Popular comes first with its 20 topics, each in its category color', async () => {
  const { page, close } = await onboarding();
  assert.equal(await page.locator('.bres h2.sec').first().textContent(), 'Popular');
  const popular = page.locator('.bres .chips').first();
  assert.equal(await popular.locator('button').count(), 20);
  // The dot carries the category color; the screen shows it matte (mixed with gray).
  const dot = await popular.locator('button', { hasText: /^Negotiation$/ }).locator('.dot').evaluate(el => [el.style.getPropertyValue('--c'), getComputedStyle(el).backgroundColor]);
  assert.equal(dot[0], '#C2401F');
  assert.notEqual(dot[1], 'rgb(194, 64, 31)');
  await close();
});

test('Use sample topics picks the six samples', async () => {
  const { page, dump, close } = await onboarding();
  await page.getByRole('button', { name: 'Use the sample topics' }).click();
  const ids = ['negotiation', 'economics', 'personal-finance', 'business-rules', 'psychology', 'learning-how-to-learn'];
  const d = await until(async () => { const x = await dump(); return x['settings/main']?.onboarded && ids.every(id => x[`topics/${id}`]) && x; });
  assert.deepEqual(ranks(d, ids), [1, 2, 3, 4, 5, 6]);
  assert.equal(Object.keys(d).filter(k => k.startsWith('topics/')).length, 6);
  await close();
});

test('the onboarding footer sits on the bottom edge with nothing showing below it', async () => {
  const { page, close } = await onboarding();
  const vh = await page.evaluate(() => innerHeight);
  const box = await page.locator('.bfoot').boundingBox();
  assert.ok(Math.abs(box.y + box.height - vh) <= 1, `footer bottom ${box.y + box.height} vs ${vh}`);
  await page.locator('.bscroll').evaluate(el => { el.scrollTop = el.scrollHeight / 2; });
  await sleep(100);
  const under = await page.evaluate(h => !!document.elementFromPoint(200, h - 2)?.closest('.bfoot'), vh);
  assert.equal(under, true);
  await close();
});

function threeTopics() {
  const seed = fixture('seed-basic');
  seed['topics/psychology'] = { ...seed['topics/economics'], name: 'Psychology', category: 'mind', rank: 3 };
  return seed;
}
async function settingsWith(seed) {
  const app = await openApp({ seed });
  await app.page.locator('.gear').click({ timeout: 5000 });
  await app.page.getByRole('heading', { name: 'Settings', level: 1 }).waitFor({ timeout: 3000 });
  return app;
}

test('move to top and remove', async () => {
  const { page, dump, close } = await settingsWith(threeTopics());
  await page.getByRole('button', { name: 'Move Psychology to the top' }).click();
  const d = await until(async () => { const x = await dump(); return x['topics/psychology'].rank === 1 && x; });
  assert.deepEqual(ranks(d, ['psychology', 'negotiation', 'economics']), [1, 2, 3]);
  await until(async () => (await page.locator('.tlist .tn').first().textContent()) === 'Psychology');
  assert.deepEqual(await page.locator('.tlist .tn').allTextContents(), ['Psychology', 'Negotiation', 'Economics']);
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.getByRole('button', { name: 'Remove Economics' }).click();
  assert.ok(await until(async () => !(await dump())['topics/economics']));
  await until(async () => (await page.locator('.tlist .tn').count()) === 2);
  assert.equal(await page.locator('.tlist .tn').count(), 2);
  await close();
});

test('Add topics shows current topics as picked and adds new ones at the bottom', async () => {
  const { page, dump, close } = await settingsWith(fixture('seed-basic'));
  await page.getByRole('button', { name: 'Add topics' }).click();
  await page.getByRole('heading', { name: 'Add topics', level: 1 }).waitFor({ timeout: 2000 });
  assert.equal(await page.locator('.bfoot').count(), 0);
  assert.equal(await chip(page, 'Negotiation').getAttribute('aria-pressed'), 'true');
  assert.equal(await chip(page, 'Economics').getAttribute('aria-pressed'), 'true');
  assert.equal(await chip(page, 'Psychology').getAttribute('aria-pressed'), 'false');
  await chip(page, 'Psychology').click();
  await chip(page, 'Personal finance').click();
  const d = await until(async () => { const x = await dump(); return x['topics/personal-finance'] && x; });
  assert.deepEqual(ranks(d, ['negotiation', 'economics', 'psychology', 'personal-finance']), [1, 2, 3, 4]);
  await page.getByRole('button', { name: 'Settings' }).click();
  await until(async () => (await page.locator('.tlist .tn').count()) === 4);
  assert.deepEqual(await page.locator('.tlist .tn').allTextContents(), ['Negotiation', 'Economics', 'Psychology', 'Personal finance']);
  await close();
});

test('drag a topic by its handle to reorder (Sortable loaded)', async () => {
  const { page, dump, errors, close } = await settingsWith(threeTopics());
  assert.equal(await page.locator('.tlist.sortable').count(), 1);
  const handle = page.locator('.tlist li[data-id=psychology] .handle');
  const target = await page.locator('.tlist li[data-id=negotiation]').boundingBox();
  const from = await handle.boundingBox();
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  for (let i = 1; i <= 12; i++) await page.mouse.move(from.x + from.width / 2, from.y + (target.y + 4 - from.y) * i / 12);
  await page.mouse.up();
  const d = await until(async () => { const x = await dump(); return x['topics/psychology'].rank === 1 && x; });
  assert.deepEqual(ranks(d, ['psychology', 'negotiation', 'economics']), [1, 2, 3]);
  assert.deepEqual(errors, []);
  await close();
});

test('without Sortable the list has no handles and move to top still works', async () => {
  const app = await openApp({ seed: threeTopics(), sortable: false });
  await app.page.locator('.gear').click({ timeout: 5000 });
  await app.page.locator('.tlist li').first().waitFor({ timeout: 3000 });
  assert.equal(await app.page.locator('.tlist.sortable').count(), 0);
  assert.equal(await app.page.locator('.tlist .handle').first().isVisible(), false);
  await app.page.getByRole('button', { name: 'Move Economics to the top' }).click();
  assert.ok(await until(async () => (await app.dump())['topics/economics'].rank === 1));
  await app.close();
});
