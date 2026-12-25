import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildWriteOps } from '../../research/ops.mjs';

const good = JSON.parse(readFileSync(new URL('../fixtures/good-card.json', import.meta.url)));
const now = Date.parse('2026-12-25T01:20:05Z');
const runId = 'run-20261225-0107';
const ID = 'negotiation-20261225012005-00';

test('buildWriteOps writes card, deep and angles', () => {
  const { ops, ids } = buildWriteOps({ runId, now, cards: [{ ...good, requestId: null }],
    angles: { negotiation: { version: 3, items: [{ id: 'old', angle: 'x', createdAt: 'y' }] } } });
  assert.deepEqual(ids, [ID]);
  assert.equal(ops[0].op, 'set'); assert.equal(ops[0].path, `cards/${ID}`); assert.equal(ops[0].ifVersion, undefined);
  assert.deepEqual(Object.keys(ops[0].data).sort(), ['angle', 'big', 'createdAt', 'drawing', 'hook', 'inReview', 'minutes', 'reaction', 'requestId', 'review', 'runId', 'saved', 'seen', 'title', 'topicId']);
  assert.equal(ops[0].data.seen, false); assert.equal(ops[0].data.runId, runId); assert.equal(ops[0].data.createdAt, '2026-12-25T01:20:05.000Z');
  assert.deepEqual(ops[1], { op: 'set', path: `deep/${ID}`, data: { sections: good.sections, sources: good.sources } });
  assert.deepEqual(ops[2], { op: 'update', path: 'angles/negotiation', ifVersion: 3,
    data: { items: [{ id: 'old', angle: 'x', createdAt: 'y' }, { id: ID, angle: good.angle, title: good.title, createdAt: '2026-12-25T01:20:05.000Z' }] } });
  assert.equal(ops.length, 3);
});

test('a topic without an angles doc gets set; items keep the last 300', () => {
  const fresh = buildWriteOps({ runId, now, cards: [good], angles: {} }).ops[2];
  assert.deepEqual(fresh, { op: 'set', path: 'angles/negotiation', data: { topicId: 'negotiation', items: [{ id: ID, angle: good.angle, title: good.title, createdAt: '2026-12-25T01:20:05.000Z' }] } });
  const items = Array.from({ length: 300 }, (_, i) => ({ id: 'o' + i, angle: 'a', createdAt: 'c' }));
  const full = buildWriteOps({ runId, now, cards: [good], angles: { negotiation: { version: 9, items } } }).ops[2];
  assert.equal(full.data.items.length, 300); assert.equal(full.data.items[0].id, 'o1'); assert.equal(full.data.items[299].id, ID);
});

test('card ids number the batch', () => {
  const { ids } = buildWriteOps({ runId, now, cards: [good, good, good], angles: {} });
  assert.deepEqual(ids, [ID, 'negotiation-20261225012005-01', 'negotiation-20261225012005-02']);
});

test('requests served by the batch are marked done with their version; unknown ones are skipped', () => {
  const { ops, skipped } = buildWriteOps({ runId, now, angles: {},
    cards: [{ ...good, requestId: 'req-a' }, { ...good, requestId: 'req-missing' }],
    requests: { 'req-a': { version: 2 } } });
  assert.deepEqual(ops.at(-1), { op: 'update', path: 'requests/req-a', ifVersion: 2, data: { done: true, doneAt: '2026-12-25T01:20:05.000Z' } });
  assert.equal(ops.filter(o => o.path.startsWith('requests/')).length, 1);
  assert.deepEqual(skipped, ['req-missing']);
});

test('the card document keeps its drawing (aesthetic pass)', () => {
  const { ops, ids } = buildWriteOps({ runId, now, cards: [good], angles: {} });
  const card = ops.find(o => o.path === `cards/${ids[0]}`);
  assert.equal(card.data.drawing, 'balance');
});
