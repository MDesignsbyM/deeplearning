import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('app/index.html', 'utf8');

// The owner picked the name Rabbit Hole (Task 11). claude.ai shows the artifact title, which matches this.
test('the page is called Rabbit Hole, and its search text names it', () => {
  assert.match(html, /<title>Rabbit Hole<\/title>/);
  const search = html.match(/<meta name="claude:search" content="([^"]*)">/)?.[1] ?? '';
  assert.match(search, /Rabbit Hole/);
  assert.ok(search.length < 600, `search text is ${search.length} characters`);
  assert.doesNotMatch(html, /Learning feed/);
});
