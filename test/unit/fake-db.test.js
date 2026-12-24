import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeDb } from '../fake-db.js';

const settle = (ms = 20) => new Promise(r => setTimeout(r, ms));

test('paths: documents have an even number of segments', () => {
  const db = createFakeDb();
  assert.throws(() => db.doc('cards'), TypeError);
  assert.throws(() => db.collection('cards/c1'), TypeError);
  assert.equal(db.doc('cards/c1').id, 'c1');
});

test('get, set and frozen data', async () => {
  const db = createFakeDb();
  assert.equal((await db.doc('cards/c1').get()).exists, false);
  await db.doc('cards/c1').set({ a: 1 });
  const snap = await db.doc('cards/c1').get();
  assert.equal(snap.exists, true); assert.equal(snap.id, 'c1'); assert.deepEqual(snap.data(), { a: 1 });
  assert.ok(Object.isFrozen(snap.data()));
  assert.deepEqual(snap.metadata, { fromCache: false, hasPendingWrites: false });
});

test('update merges nested objects and replaces arrays; update on missing rejects', async () => {
  const db = createFakeDb({ seed: { 'cards/c1': { review: { step: 0, due: 'x' }, list: [1, 2] } } });
  await db.doc('cards/c1').update({ review: { step: 1 }, list: [3] });
  assert.deepEqual(db._dump()['cards/c1'], { review: { step: 1, due: 'x' }, list: [3] });
  await assert.rejects(db.doc('cards/none').update({ a: 1 }), e => e.code === 'invalid_argument');
});

test('orderBy puts missing fields last; where and limit', async () => {
  const db = createFakeDb({ seed: {
    'cards/a': { seen: true, lastShownAt: '2026-12-02' }, 'cards/b': { seen: true },
    'cards/c': { seen: true, lastShownAt: '2026-12-01' }, 'cards/d': { seen: false, lastShownAt: '2026-11-01' },
  } });
  const all = await db.collection('cards').where('seen', '==', true).orderBy('lastShownAt').get();
  assert.deepEqual(all.docs.map(d => d.id), ['c', 'a', 'b']);
  const two = await db.collection('cards').where('seen', '==', true).orderBy('lastShownAt', 'desc').limit(2).get();
  assert.deepEqual(two.docs.map(d => d.id), ['a', 'c']);
  assert.deepEqual((await db.collection('cards').get()).docs.map(d => d.id), ['a', 'b', 'c', 'd']);
});

test('onSnapshot fires on outside writes, with docChanges', async () => {
  const db = createFakeDb({ seed: { 'cards/a': { seen: false } } });
  const snaps = [];
  const stop = db.collection('cards').where('seen', '==', false).onSnapshot(s => snaps.push(s));
  await settle();
  db._write('cards/b', { seen: false });
  await settle();
  assert.equal(snaps.length, 2);
  assert.deepEqual(snaps[1].docs.map(d => d.id), ['a', 'b']);
  assert.deepEqual(snaps[1].docChanges().map(c => [c.type, c.doc.id]), [['added', 'b']]);
  stop();
  db._write('cards/c', { seen: false });
  await settle();
  assert.equal(snaps.length, 2);
});

test('test helpers: failNext, write log, concurrency', async () => {
  const db = createFakeDb({ seed: { 'cards/a': { n: 1 } } });
  db._failNext('cards/a', 'unavailable');
  await assert.rejects(db.doc('cards/a').update({ n: 2 }), e => e.code === 'unavailable');
  await Promise.all([db.doc('cards/a').update({ n: 3 }), db.doc('cards/a').update({ n: 4 })]);
  assert.equal(db._maxConcurrentWrites('cards/a'), 2);
  assert.deepEqual(db._writes(), ['cards/a', 'cards/a']);
});
