import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ENCORE_MIN_AGE_MS, HISTORY_MS, topicWeights, buildFeed, lessPrompt } from '../../app/js/logic/feed.js';

const now = Date.parse('2026-12-25T08:00:00Z'), DAY = 864e5, iso = ms => new Date(ms).toISOString();
const topics = [{ id: 'a', rank: 1 }, { id: 'b', rank: 2 }];
const fresh = (id, topicId, x = {}) => ({ id, topicId, seen: false, createdAt: '2026-12-25T01:10:00.000Z', ...x });
const ids = r => r.map(x => x.id);

test('encore waits 3 days', () => assert.equal(ENCORE_MIN_AGE_MS, 3 * DAY));

test('topic weights: rank, Less halves, a Like adds half', () => {
  const t = [
    { id: 'a', rank: 1, lessAt: [iso(now - DAY)] },
    { id: 'b', rank: 2, likedAt: [iso(now - DAY)] },
    { id: 'c', rank: 3, lessAt: [iso(now - 8 * DAY)] },
  ];
  assert.deepEqual(topicWeights(t, now), { a: 1.5, b: 3, c: 1 });
});

test('fresh cards interleave by rank weight', () => {
  const cards = ['a1', 'a2', 'a3'].map(i => fresh(i, 'a')).concat(['b1', 'b2', 'b3'].map(i => fresh(i, 'b')));
  assert.deepEqual(ids(buildFeed({ now, topics, cards })), ['a1', 'b1', 'a2', 'a3', 'b2', 'b3']);
});

test('within a topic, request cards first, then oldest first', () => {
  const cards = [fresh('a1', 'a', { createdAt: '2026-12-25T01:00:00.000Z' }), fresh('a2', 'a', { requestId: 'req-q', createdAt: '2026-12-25T02:00:00.000Z' })];
  assert.deepEqual(ids(buildFeed({ now, topics, cards })), ['a2', 'a1']);
});

test('less halves a topic per Less in 7 days', () => {
  const t = [{ id: 'a', rank: 1, lessAt: [iso(now - DAY), iso(now - 2 * DAY)] }, { id: 'b', rank: 2 }];
  const cards = [fresh('a1', 'a'), fresh('a2', 'a'), fresh('b1', 'b'), fresh('b2', 'b')];
  assert.deepEqual(ids(buildFeed({ now, topics: t, cards })), ['b1', 'a1', 'b2', 'a2']);
});

test('then due review, then encore, each card once', () => {
  const cards = [
    fresh('f1', 'a'),
    { id: 'r1', topicId: 'b', seen: true, inReview: true, review: { step: 0, due: iso(now - 1) }, lastShownAt: iso(now - 5 * DAY) },
    { id: 'e1', topicId: 'a', seen: true, reaction: null, lastShownAt: iso(now - 5 * DAY) },
    { id: 'e0', topicId: 'a', seen: true, reaction: null, lastShownAt: iso(now - 9 * DAY) },
    { id: 'recent', topicId: 'a', seen: true, lastShownAt: iso(now - DAY) },
    { id: 'less', topicId: 'a', seen: true, reaction: 'less', lastShownAt: iso(now - 5 * DAY) },
  ];
  assert.deepEqual(buildFeed({ now, topics, cards }), [{ id: 'recent', kind: 'read' },
    { id: 'f1', kind: 'fresh' }, { id: 'r1', kind: 'review' }, { id: 'e0', kind: 'encore' }, { id: 'e1', kind: 'encore' }]);
});

test('reviews not yet due stay out (shown 3 days ago); one shown yesterday sits in the history', () => {
  const r = x => ({ id: 'r2', topicId: 'a', seen: true, inReview: true, review: { step: 1, due: iso(now + DAY) }, ...x });
  assert.deepEqual(buildFeed({ now, topics, cards: [r({ lastShownAt: iso(now - 3 * DAY) })] }), []);
  assert.deepEqual(buildFeed({ now, topics, cards: [r({ lastShownAt: iso(now - DAY) })] }), [{ id: 'r2', kind: 'read' }]);
});

test('Review Focus 5: removed topics leave fresh and encore, saved review stays', () => {
  const cards = [fresh('x1', 'gone'),
    { id: 'x2', topicId: 'gone', seen: true, lastShownAt: iso(now - 5 * DAY) },
    { id: 's1', topicId: 'gone', seen: true, saved: true, inReview: true, review: { step: 1, due: iso(now - 1) } }];
  assert.deepEqual(buildFeed({ now, topics, cards }), [{ id: 's1', kind: 'review' }]);
});

test('lessPrompt', () => {
  const t = [{ id: 'a', rank: 1, lessAt: [iso(now - DAY), iso(now - 2 * DAY), iso(now - 3 * DAY)] }, { id: 'b', rank: 2, lessAt: [iso(now - 8 * DAY)] }];
  assert.deepEqual(lessPrompt(t, now), ['a']);
});

test('a card waiting for its next review stays out of encore', () => {
  const cards = [{ id: 'w1', topicId: 'a', seen: true, reaction: 'like', inReview: true, review: { step: 2, due: iso(now + 3 * DAY) }, lastShownAt: iso(now - 4 * DAY) }];
  assert.deepEqual(buildFeed({ now, topics, cards }), []);
});

test('history keeps read cards for 48 hours', () => assert.equal(HISTORY_MS, 2 * DAY));

test('cards read in the last 48 hours come first, oldest read first, as read', () => {
  const read = (id, h, x = {}) => ({ id, topicId: 'a', seen: true, seenAt: iso(now - h * 3600e3), lastShownAt: iso(now - h * 3600e3), ...x });
  const cards = [read('r1', 1), read('r47', 47), read('r49', 49), fresh('f1', 'a')];
  assert.deepEqual(buildFeed({ now, topics, cards }), [{ id: 'r47', kind: 'read' }, { id: 'r1', kind: 'read' }, { id: 'f1', kind: 'fresh' }]);
});

test('history keeps Less cards (a left swipe is the only way past a card), leaves out due reviews and unlisted topics', () => {
  const read = (id, h, x = {}) => ({ id, topicId: 'a', seen: true, seenAt: iso(now - h * 3600e3), lastShownAt: iso(now - h * 3600e3), ...x });
  const cards = [
    read('less', 1, { reaction: 'less' }),
    read('due', 30, { reaction: 'like', inReview: true, review: { step: 0, due: iso(now - 3600e3) } }),
    read('gone', 2, { topicId: 'zz' }),
    read('kept', 3, { saved: true, inReview: true, review: { step: 0, due: iso(now + DAY) } }),
  ];
  assert.deepEqual(buildFeed({ now, topics, cards }), [{ id: 'kept', kind: 'read' }, { id: 'less', kind: 'read' }, { id: 'due', kind: 'review' }]);
});

test('a card shown again today (a review) counts from its last showing', () => {
  const card = { id: 'rv', topicId: 'a', seen: true, seenAt: iso(now - 5 * DAY), lastShownAt: iso(now - 3600e3), reaction: 'like', inReview: true, review: { step: 1, due: iso(now + 3 * DAY) } };
  assert.deepEqual(buildFeed({ now, topics, cards: [card] }), [{ id: 'rv', kind: 'read' }]);
});
