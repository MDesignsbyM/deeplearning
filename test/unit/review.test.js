import { test } from 'node:test';
import assert from 'node:assert/strict';
import { INTERVALS_DAYS, startReview, advanceReview, isDue } from '../../app/js/logic/review.js';

const DAY = 864e5, t0 = Date.parse('2026-12-25T12:00:00Z'), iso = ms => new Date(ms).toISOString();

test('intervals are 1, 3, 7, 21 days', () => assert.deepEqual(INTERVALS_DAYS, [1, 3, 7, 21]));

test('review steps 1, 3, 7, 21 days then stop', () => {
  assert.deepEqual(startReview(t0), { step: 0, due: iso(t0 + DAY) });
  assert.deepEqual(advanceReview({ step: 0, due: iso(t0) }, t0), { step: 1, due: iso(t0 + 3 * DAY) });
  assert.deepEqual(advanceReview({ step: 1, due: iso(t0) }, t0), { step: 2, due: iso(t0 + 7 * DAY) });
  assert.deepEqual(advanceReview({ step: 2, due: iso(t0) }, t0), { step: 3, due: iso(t0 + 21 * DAY) });
  assert.equal(advanceReview({ step: 3, due: iso(t0) }, t0), null);
});

test('isDue', () => {
  assert.equal(isDue({ step: 0, due: iso(t0) }, t0 - 1), false);
  assert.equal(isDue({ step: 0, due: iso(t0) }, t0), true);
  assert.equal(isDue(null, t0), false);
  assert.equal(isDue({ step: 0, due: 'x' }, t0), false);
});
