import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pruneCandidates } from '../../app/js/logic/prune.js';

const now = Date.parse('2026-12-25T01:30:00Z'), DAY = 864e5, iso = ms => new Date(ms).toISOString();

test('prune', () => {
  const old = iso(now - 31 * DAY), young = iso(now - 29 * DAY);
  const r = pruneCandidates({
    now,
    cards: [
      { id: 'p', seen: true, seenAt: old }, { id: 'l', seen: true, reaction: 'less', seenAt: old },
      { id: 'y', seen: true, seenAt: iso(now - DAY) }, { id: 'k', seen: true, reaction: 'like', lastShownAt: old },
      { id: 's', seen: true, saved: true, lastShownAt: old }, { id: 'u', seen: false },
    ],
    runs: [{ id: 'r1', startedAt: iso(now - 91 * DAY) }, { id: 'r2', startedAt: iso(now - 10 * DAY) }],
    requests: [{ id: 'q1', done: true, doneAt: old }, { id: 'q2', done: false, createdAt: old }],
  });
  assert.deepEqual(r, { cards: ['p', 'l'], runs: ['r1'], requests: ['q1'] });
});

test('read cards go 48 hours after reading unless liked or saved (owner, 2026-12-24)', () => {
  const r = pruneCandidates({
    now,
    cards: [
      { id: 'old', seen: true, seenAt: iso(now - 49 * 3600e3), lastShownAt: iso(now - 3600e3) },
      { id: 'less', seen: true, reaction: 'less', seenAt: iso(now - 49 * 3600e3) },
      { id: 'young', seen: true, seenAt: iso(now - 47 * 3600e3) },
      { id: 'liked', seen: true, reaction: 'like', inReview: true, seenAt: iso(now - 5 * DAY) },
      { id: 'saved', seen: true, saved: true, inReview: true, seenAt: iso(now - 5 * DAY) },
      { id: 'unseen', seen: false, seenAt: null },
    ],
  });
  assert.deepEqual(r.cards, ['old', 'less']);
});
