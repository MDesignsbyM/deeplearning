import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeDb } from '../fake-db.js';
import { createStore } from '../../app/js/store.js';
import { DEFAULTS } from '../../app/js/logic/settings.js';

const settle = (ms = 20) => new Promise(r => setTimeout(r, ms));
function open(seed, opts = {}) {
  const db = createFakeDb({ seed, ...opts.db });
  const changes = [], errors = [];
  const store = createStore(db, { onChange: (kind, detail) => changes.push([kind, detail]), onError: e => errors.push(e), retryDelay: () => 1 });
  store.start();
  return { db, store, changes, errors };
}
const card = x => ({ topicId: 'a', seen: false, saved: false, inReview: false, reaction: null, review: null, createdAt: '2026-12-25T01:00:00.000Z', ...x });

test('opens exactly the nine subscriptions and loads state', async () => {
  const { store } = open({ 'topics/b': { rank: 2 }, 'topics/a': { rank: 1 }, 'cards/c1': card(), 'runs/r1': { startedAt: '2026-12-25T01:07:00.000Z' },
    'requests/req-c1': { cardId: 'c1', topicId: 'a', done: false } });
  assert.equal(store.subscriptionCount(), 9);
  await settle();
  const s = store.state();
  assert.deepEqual(s.loaded, { topics: true, settings: true, cards: true });
  assert.deepEqual(s.topics.map(t => t.id), ['a', 'b']);
  assert.equal(s.cards.get('c1').topicId, 'a');
  assert.equal(s.runs[0].id, 'r1');
  assert.equal(s.openRequests[0].id, 'req-c1');
  assert.equal(s.settingsExists, false);
  assert.deepEqual(s.settings, DEFAULTS);
});

test('Review Focus 2: saving settings keeps fields Claude owns', async () => {
  const { db, store } = open({ 'settings/main': { taskUrl: 'https://claude.ai/code/routines/trig_x', nightlyCap: 12, timeZone: 'Europe/Paris' } });
  await settle();
  await store.saveSettings({ feedMode: 'swipe' });
  assert.deepEqual(db._dump()['settings/main'], { taskUrl: 'https://claude.ai/code/routines/trig_x', nightlyCap: 12, timeZone: 'Europe/Paris', feedMode: 'swipe' });
});

test('first save on an empty db sets defaults plus the patch; a second save merges', async () => {
  const { db, store } = open({});
  await settle();
  await Promise.all([store.saveSettings({ onboarded: true }), store.saveSettings({ feedMode: 'swipe' })]);
  assert.deepEqual(db._dump()['settings/main'], { ...DEFAULTS, onboarded: true, feedMode: 'swipe' });
});

test('saving before settings load rejects', async () => {
  const { store, db } = open({}, { db: { delayMs: 1000 } });
  await assert.rejects(store.saveSettings({ onboarded: true }), /settings-not-loaded/);
  assert.deepEqual(db._dump(), {});
});

test('writes to one document never overlap', async () => {
  const { db, store } = open({ 'cards/c1': card() });
  await settle();
  store.updateCard('c1', { reaction: 'like' });
  store.updateCard('c1', { saved: true });
  await settle(60);
  assert.equal(db._maxConcurrentWrites('cards/c1'), 1);
  assert.equal(db._dump()['cards/c1'].reaction, 'like');
  assert.equal(db._dump()['cards/c1'].saved, true);
});

test('a card in two queries stays when it leaves one', async () => {
  const { db, store } = open({ 'cards/c1': card({ saved: true }) });
  await settle();
  db._write('cards/c1', card({ saved: true, seen: true, lastShownAt: '2026-12-25T08:00:00.000Z' }));
  await settle();
  assert.equal(store.state().cards.get('c1').seen, true);
  db._write('cards/c1', card({ saved: false, seen: true, lastShownAt: '2026-12-25T08:00:00.000Z' }));
  await settle();
  assert.equal(store.state().cards.has('c1'), true, 'still held by the seen query');
});

test('a card no query holds leaves the state', async () => {
  const { db, store } = open({ 'cards/c1': card() });
  await settle();
  await db.doc('cards/c1').delete();
  await settle();
  assert.equal(store.state().cards.has('c1'), false);
});

test('Review Focus 1 support: card changes report which cards were added, changed, removed', async () => {
  const { db, store, changes } = open({ 'cards/c1': card() });
  await settle();
  changes.length = 0;
  db._write('cards/c2', card());
  db._write('cards/c1', card({ reaction: 'like' }));
  await settle();
  const merged = changes.filter(([k]) => k === 'cards').map(([, d]) => d);
  assert.deepEqual(merged.flatMap(d => d.added), ['c2']);
  assert.deepEqual(merged.flatMap(d => d.changed), ['c1']);
  assert.ok(store.state().cards.get('c1').reaction === 'like');
});

test('saveTopicOrder writes only changed ranks', async () => {
  const { db, store } = open({ 'topics/a': { rank: 1 }, 'topics/b': { rank: 2 }, 'topics/c': { rank: 3 } });
  await settle();
  await store.saveTopicOrder(['b', 'a', 'c']);
  assert.deepEqual(db._writes().sort(), ['topics/a', 'topics/b']);
  assert.equal(db._dump()['topics/b'].rank, 1);
});

test('addTopic goes last; removeTopic deletes', async () => {
  const { db, store } = open({ 'topics/a': { rank: 1 } });
  await settle();
  await store.addTopic({ id: 'custom-x', name: 'X', category: null, custom: true });
  const t = db._dump()['topics/custom-x'];
  assert.equal(t.rank, 2); assert.equal(t.custom, true); assert.deepEqual(t.likedAt, []);
  await store.removeTopic('a');
  assert.equal(db._dump()['topics/a'], undefined);
});

test('addTopic takes an explicit rank, so quick picks before a snapshot keep their order', async () => {
  const { db, store } = open({});
  await settle();
  await Promise.all(['a', 'b', 'c'].map((id, i) => store.addTopic({ id, name: id.toUpperCase(), category: null, rank: i + 1 })));
  const d = db._dump();
  assert.deepEqual(['a', 'b', 'c'].map(id => d[`topics/${id}`].rank), [1, 2, 3]);
});

test('requests: add, then cancel marks done and cancelled', async () => {
  const { db, store } = open({});
  await settle();
  await store.addRequest({ cardId: 'c1', topicId: 'a' });
  assert.equal(db._dump()['requests/req-c1'].done, false);
  await store.cancelRequest('c1');
  const r = db._dump()['requests/req-c1'];
  assert.equal(r.done, true); assert.equal(r.cancelled, true);
});

test('unavailable is retried once; quota_exceeded reaches onError', async () => {
  const { db, store, errors } = open({ 'cards/c1': card() });
  await settle();
  db._failNext('cards/c1', 'unavailable');
  await store.updateCard('c1', { saved: true });
  assert.equal(db._dump()['cards/c1'].saved, true);
  assert.equal(errors.length, 0);
  db._failNext('cards/c1', 'quota_exceeded');
  await assert.rejects(store.updateCard('c1', { saved: false }));
  assert.deepEqual(errors.map(e => e.code), ['quota_exceeded']);
});

test('getDeep returns the deep dive, or null for a missing one, and caches', async () => {
  const { db, store } = open({ 'deep/c1': { sections: [{ heading: 'h', body: 'b' }], sources: [] } });
  await settle();
  assert.equal((await store.getDeep('c1')).sections[0].heading, 'h');
  assert.equal(await store.getDeep('nope'), null);
  db._write('deep/c1', { sections: [], sources: [] });
  assert.equal((await store.getDeep('c1')).sections.length, 1);
});

test("a card's newest body survives deliveries from other queries", async () => {
  const { db, store } = open({ 'cards/c1': card({ saved: true, title: 'old' }) });
  await settle();
  db._write('cards/c1', card({ saved: true, title: 'new' }));
  await settle();
  db._write('cards/c2', card({ seen: true, lastShownAt: '2026-12-20T00:00:00.000Z' }));
  await settle();
  db._write('cards/c3', card({ inReview: true }));
  await settle();
  assert.equal(store.state().cards.get('c1').title, 'new');
});

test('cards read recently load even past the 80 oldest seen cards', async () => {
  const seed = {};
  for (let i = 0; i < 80; i++) seed[`cards/old${i}`] = card({ seen: true, seenAt: '2026-12-01T00:00:00.000Z', lastShownAt: `2026-12-01T00:${String(i % 60).padStart(2, '0')}:00.000Z` });
  seed['cards/new'] = card({ seen: true, seenAt: '2026-12-24T12:00:00.000Z', lastShownAt: '2026-12-24T12:00:00.000Z' });
  const { store } = open(seed);
  await settle();
  assert.ok(store.state().cards.has('new'));
  assert.equal(store.state().loaded.cards, true);
});
