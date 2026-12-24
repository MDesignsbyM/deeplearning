import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shares, splitBatches, planRun, RECENT_WINDOW_MS } from '../../app/js/logic/allocation.js';

const T = ids => ids.map((id, i) => ({ id, rank: i + 1 }));
const now = Date.parse('2026-12-25T01:07:00Z');
const H = 3600e3;
const base = {
  now, settings: { pileTarget: 120, nightlyCap: 30, pausedUntil: null },
  topics: T(['a', 'b', 'c']), unreadCards: [], recentCards: [], openRequests: [],
};
const n = (k, topicId) => Array.from({ length: k }, () => ({ topicId }));

test('recent window is 6 hours', () => assert.equal(RECENT_WINDOW_MS, 6 * H));

test('shares use (n - i) weights with a floor of 1', () => {
  assert.deepEqual(shares(T(['a', 'b', 'c']), 120), { a: 60, b: 40, c: 20 });
  const many = shares(T(Array.from({ length: 40 }, (_, i) => 't' + i)), 120);
  assert.equal(many.t0, 6);
  assert.equal(many.t39, 1);
});

test('shares follow rank, not list order', () => {
  assert.deepEqual(shares([{ id: 'c', rank: 3 }, { id: 'a', rank: 1 }, { id: 'b', rank: 2 }], 120), { a: 60, b: 40, c: 20 });
});

test('splitBatches', () => {
  assert.deepEqual(splitBatches(12), [4, 4, 4]);
  assert.deepEqual(splitBatches(11), [4, 4, 3]);
  assert.deepEqual(splitBatches(7), [4, 3]);
  assert.deepEqual(splitBatches(6), [3, 3]);
  assert.deepEqual(splitBatches(5), [5]);
  assert.deepEqual(splitBatches(2), [2]);
  assert.deepEqual(splitBatches(0), []);
});

test('stops in spec order', () => {
  assert.equal(planRun({ ...base, settings: { ...base.settings, pausedUntil: '2026-12-25T10:00:00.000Z' } }).reason, 'paused');
  assert.equal(planRun({ ...base, topics: [] }).reason, 'no-topics');
  assert.equal(planRun({ ...base, unreadCards: [...n(60, 'a'), ...n(40, 'b'), ...n(20, 'c')] }).reason, 'pile-full');
  assert.equal(planRun({ ...base, recentCards: Array(30).fill({ createdAt: new Date(now - H).toISOString() }) }).reason, 'cap-reached');
  assert.equal(planRun({ ...base, topics: [] }).action, 'stop');
});

test('an expired pause does not stop', () => {
  assert.equal(planRun({ ...base, settings: { ...base.settings, pausedUntil: '2026-12-24T10:00:00.000Z' } }).action, 'research');
});

test('cap counts only cards created in the last 6 hours', () => {
  assert.equal(planRun({ ...base, recentCards: Array(20).fill({ createdAt: new Date(now - H).toISOString() }) }).capRemaining, 10);
  assert.equal(planRun({ ...base, recentCards: Array(30).fill({ createdAt: new Date(now - 7 * H).toISOString() }) }).capRemaining, 30);
});

test('when gaps exceed the cap, the cap is shared in proportion to the gaps', () => {
  const r = planRun(base);
  assert.equal(r.total, 30);
  assert.deepEqual(r.batches.map(b => [b.topicId, b.count]), [['a', 5], ['a', 5], ['a', 5], ['b', 5], ['b', 5], ['c', 5]]);
});

test('when gaps fit under the cap, every gap is filled', () => {
  const r = planRun({ ...base, unreadCards: [...n(55, 'a'), ...n(38, 'b'), ...n(20, 'c')] });
  assert.deepEqual(r.batches.map(b => [b.topicId, b.count]), [['a', 5], ['b', 2]]);
  assert.equal(r.total, 7);
});

test('requests come first and carry their ids', () => {
  const r = planRun({
    ...base, settings: { ...base.settings, nightlyCap: 3 },
    openRequests: [
      { id: 'req-x', topicId: 'c', createdAt: '2026-12-24T20:00:00.000Z' },
      { id: 'req-gone', topicId: 'gone', createdAt: '2026-12-24T19:00:00.000Z' },
    ],
  });
  assert.deepEqual(r.batches, [
    { topicId: 'a', count: 1, requestIds: [] },
    { topicId: 'b', count: 1, requestIds: [] },
    { topicId: 'c', count: 1, requestIds: ['req-x'] },
  ]);
});

test('missing settings fall back to defaults', () => {
  const r = planRun({ ...base, settings: {} });
  assert.equal(r.capRemaining, 30);
});

test('Review Focus 5: unread cards of removed topics do not count', () => {
  const r = planRun({ ...base, unreadCards: n(120, 'gone') });
  assert.equal(r.action, 'research');
  assert.equal(r.unread, 0);
});
