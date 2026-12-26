import { test } from 'node:test';
import assert from 'node:assert/strict';
import { artWindow } from '../../app/js/logic/art-window.js';

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

test('art is drawn for the card on screen and two on each side', () => {
  assert.deepEqual(artWindow(0, 20, new Set()), { add: [0, 1, 2], remove: [] });
  assert.deepEqual(artWindow(19, 20, new Set()), { add: [17, 18, 19], remove: [] });
});

test('art more than four cards away is removed; art within four stays', () => {
  assert.deepEqual(artWindow(10, 20, new Set([0, 1, 2])), { add: range(8, 12), remove: [0, 1, 2] });
  assert.deepEqual(artWindow(10, 20, new Set([7, 8])), { add: [9, 10, 11, 12], remove: [] });
  assert.deepEqual(artWindow(10, 20, new Set([14, 15])), { add: range(8, 12), remove: [15] });
});

test('positions past the end are removed (cards dropped from the feed)', () => {
  assert.deepEqual(artWindow(2, 3, new Set([0, 5])), { add: [1, 2], remove: [5] });
});
