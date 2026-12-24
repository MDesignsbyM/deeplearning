import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { openApp, shutdown, fixture } from './helpers.mjs';

after(shutdown);
const visible = (page, text, timeout = 4000) => page.getByText(text).first().waitFor({ state: 'visible', timeout });

test('shows the first card from storage', async () => {
  const { page, errors, close } = await openApp({ seed: fixture('seed-basic') });
  await visible(page, 'The first number anchors the whole talk');
  assert.deepEqual(errors, []);
  await close();
});

test('Review Focus 3: no db says storage is unavailable', async () => {
  const { page, errors, close } = await openApp({ nodb: true });
  await visible(page, "Storage isn't available here");
  assert.deepEqual(errors, []);
  await close();
});

test('Review Focus 3: slow db says the cards cannot be reached yet', async () => {
  const { page, close } = await openApp({ seed: fixture('seed-basic'), delayMs: 5000, testHooks: { loadTimeoutMs: 300 } });
  await visible(page, "Can't reach your cards yet", 3000);
  await close();
});

test('Review Focus 3: the cards replace the message once the db answers', async () => {
  const { page, close } = await openApp({ seed: fixture('seed-basic'), delayMs: 1200, testHooks: { loadTimeoutMs: 300 } });
  await visible(page, "Can't reach your cards yet", 3000);
  await visible(page, 'The first number anchors the whole talk', 5000);
  assert.equal(await page.getByText("Can't reach your cards yet").count(), 0);
  await close();
});

test('Review Focus 3: an empty db opens onboarding', async () => {
  const { page, close } = await openApp({});
  await page.getByRole('heading', { name: 'What do you want to learn?' }).waitFor({ timeout: 4000 });
  await close();
});
