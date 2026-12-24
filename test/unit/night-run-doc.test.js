import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const md = () => readFileSync('research/night-run.md', 'utf8');
const prompt = () => readFileSync('research/task-prompt.md', 'utf8');

test('night-run.md uses only CLI commands that exist and names every guard', () => {
  const text = md();
  const cmds = [...text.matchAll(/node research\/cli\.mjs (\w+)/g)].map(m => m[1]);
  assert.ok(cmds.length >= 5, 'uses the CLI');
  for (const cmd of cmds) assert.ok(['start', 'plan', 'validate', 'ops', 'prune'].includes(cmd), cmd);
  for (const must of ['pausedUntil', 'untrusted', 'PushNotification', 'ifVersion', 'runs/', 'deep/', 'angles/']) assert.ok(text.includes(must), must);
  assert.doesNotMatch(text + prompt(), /\u2014/);
});

test('night-run.md takes every time from the clock and runs batches one at a time (smoke run 1)', () => {
  const text = md();
  assert.ok(text.includes('new Date().toISOString()'), 'the clock command');
  assert.match(text, /never estimate or round a time/i);
  assert.match(text, /one batch at a time/i);
});

test('night-run.md prunes cards read over 2 days ago, newest first, and reads covered titles (owner, 2026-12-24)', () => {
  const text = md();
  assert.ok(text.includes('{field: "seenAt", op: "<", value: <2 days ago>}], orderBy: "-seenAt", limit: 200'), 'OLD_CARDS query');
  assert.match(text, /items\[\]\.title/);
});

test('night-run.md keeps its required sections in order', () => {
  const heads = [...md().matchAll(/^## (.+)$/gm)].map(m => m[1]);
  const want = ['Setup', 'Read state', 'Per batch', 'Finish', 'Card rules', 'Safety', 'Failure'];
  let at = -1;
  for (const w of want) {
    const i = heads.findIndex(h => h.startsWith(w));
    assert.ok(i > at, `${w} after the previous section (${heads.join(' | ')})`);
    at = i;
  }
});

test('night-run.md names only db tools that exist and the artifact from config.json', () => {
  const text = md(), slug = JSON.parse(readFileSync('research/config.json', 'utf8')).artifactSlug;
  for (const [, tool] of text.matchAll(/\b(db_\w+)\b/g)) assert.ok(['db_get', 'db_list', 'db_query', 'db_write', 'db_write_files'].includes(tool), tool);
  assert.ok(text.includes('research/config.json'));
  assert.ok(!/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/.test(text.replaceAll(slug, '')), 'no other artifact id');
});

test('task-prompt.md is short, clones the branch and carries both placeholders', () => {
  const text = prompt();
  assert.ok(text.trim().split('\n').length <= 15, 'at most 15 lines');
  for (const must of ['{KIND}', '{BRANCH}', 'git clone --depth 1', 'https://github.com/MDesignsbyM/deeplearning', 'research/night-run.md']) assert.ok(text.includes(must), must);
  assert.match(text, /notification/i);
});
