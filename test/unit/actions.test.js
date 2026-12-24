import { test } from 'node:test';
import assert from 'node:assert/strict';
import { likePatch, unlikePatch, savePatch, unsavePatch, lessPatch, shownPatch, topicReactionPatch } from '../../app/js/logic/actions.js';
import { startReview } from '../../app/js/logic/review.js';

const DAY = 864e5, t0 = Date.parse('2026-12-25T12:00:00Z'), iso = ms => new Date(ms).toISOString();

test('like starts review once', () => {
  assert.deepEqual(likePatch({}, t0), { reaction: 'like', reactedAt: iso(t0), inReview: true, review: startReview(t0) });
  assert.deepEqual(likePatch({ inReview: true, review: { step: 2, due: 'x' } }, t0).review, { step: 2, due: 'x' });
});

test('save keeps the card and starts review once', () => {
  assert.deepEqual(savePatch({}, t0), { saved: true, savedAt: iso(t0), inReview: true, review: startReview(t0) });
  assert.deepEqual(savePatch({ inReview: true, review: { step: 1, due: 'y' } }, t0).review, { step: 1, due: 'y' });
});

test('unlike and unsave drop review only when nothing else holds it', () => {
  assert.deepEqual(unlikePatch({ reaction: 'like', saved: true }), { reaction: null, reactedAt: null });
  assert.deepEqual(unlikePatch({ reaction: 'like', saved: false }), { reaction: null, reactedAt: null, inReview: false, review: null });
  assert.deepEqual(unsavePatch({ saved: true, reaction: 'like' }), { saved: false, savedAt: null });
  assert.deepEqual(unsavePatch({ saved: true, reaction: null }), { saved: false, savedAt: null, inReview: false, review: null });
});

test('less marks seen and leaves review unless saved', () => {
  assert.deepEqual(lessPatch({ reaction: 'like', saved: false }, t0),
    { reaction: 'less', reactedAt: iso(t0), seen: true, seenAt: iso(t0), lastShownAt: iso(t0), inReview: false, review: null });
  assert.deepEqual(lessPatch({ seen: true, seenAt: 'old', saved: true, inReview: true, review: { step: 0, due: 'z' } }, t0),
    { reaction: 'less', reactedAt: iso(t0), lastShownAt: iso(t0) });
});

test('shown', () => {
  assert.deepEqual(shownPatch({ seen: false }, 'fresh', t0), { seen: true, seenAt: iso(t0), lastShownAt: iso(t0) });
  assert.deepEqual(shownPatch({ seen: true, seenAt: 'old' }, 'fresh', t0), { lastShownAt: iso(t0) });
  assert.deepEqual(shownPatch({ inReview: true, review: { step: 3, due: 'x' } }, 'review', t0), { lastShownAt: iso(t0), inReview: false, review: null });
  assert.deepEqual(shownPatch({ inReview: true, review: { step: 0, due: 'x' } }, 'review', t0), { lastShownAt: iso(t0), review: { step: 1, due: iso(t0 + 3 * DAY) } });
  assert.deepEqual(shownPatch({ seen: true }, 'encore', t0), { lastShownAt: iso(t0) });
});

test('topic reactions keep the last 7 days, at most 10', () => {
  assert.deepEqual(topicReactionPatch({ lessAt: [iso(t0 - 8 * DAY), iso(t0 - DAY)] }, 'less', t0), { lessAt: [iso(t0 - DAY), iso(t0)] });
  assert.deepEqual(topicReactionPatch({}, 'like', t0), { likedAt: [iso(t0)] });
  const many = Array.from({ length: 12 }, (_, i) => iso(t0 - (i + 1) * 3600e3));
  const r = topicReactionPatch({ likedAt: many }, 'like', t0).likedAt;
  assert.equal(r.length, 10);
  assert.equal(r[9], iso(t0));
});
