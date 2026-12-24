import { test } from 'node:test';
import assert from 'node:assert/strict';
import { esc, safeUrl, iso } from '../../app/js/util.js';

test('esc and safeUrl', () => {
  assert.equal(esc('<img src=x onerror="a">&\''), '&lt;img src=x onerror=&quot;a&quot;&gt;&amp;&#39;');
  assert.equal(esc(null), ''); assert.equal(esc(7), '7');
  assert.equal(safeUrl('https://en.wikipedia.org/wiki/X'), 'https://en.wikipedia.org/wiki/X');
  assert.equal(safeUrl('javascript:alert(1)'), null); assert.equal(safeUrl('http://a.com'), null); assert.equal(safeUrl(7), null);
  assert.equal(safeUrl(' JavaScript:alert(1)'), null); assert.equal(safeUrl('not a url'), null);
});

test('iso', () => assert.equal(iso(Date.UTC(2026, 11, 25, 1, 7)), '2026-12-25T01:07:00.000Z'));
