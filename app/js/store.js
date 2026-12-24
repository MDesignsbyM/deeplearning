// The page's link to its storage: one subscription per query, merged state,
// and writes serialized per document. Never writes on load.
import { DEFAULTS, withDefaults } from './logic/settings.js';

const CARD_QUERIES = ['unseen', 'saved', 'review', 'seen', 'recent'];
const iso = ms => new Date(ms).toISOString();
const randomDelay = () => 300 + Math.random() * 600;
const toError = e => ({ code: e?.code || 'unavailable', message: e?.message || String(e) });
const sleep = ms => new Promise(r => setTimeout(r, ms));

export function createStore(db, { onChange = () => {}, onError = () => {}, retryDelay = randomDelay } = {}) {
  const st = {
    loaded: { topics: false, settings: false, cards: false },
    settingsExists: false,
    settings: withDefaults(),
    topics: [],
    cards: new Map(),
    runs: [],
    openRequests: [],
  };
  const cardSets = Object.fromEntries(CARD_QUERIES.map(q => [q, new Map()]));
  const cardDefinitive = new Set();
  const queues = new Map();
  const deepCache = new Map();
  const unsubs = [];
  let settingsWritten = false;

  const rows = snap => snap.docs.map(d => ({ id: d.id, ...d.data() }));
  const watch = (ref, next) => unsubs.push(ref.onSnapshot(next, e => onError(toError(e))));

  function onCards(name, snap) {
    const before = st.cards;
    cardSets[name] = new Map(snap.docs.map(d => [d.id, d.data()]));
    // Cards still held keep their last merged body; the delivering query's bodies are the freshest.
    const next = new Map();
    for (const q of CARD_QUERIES) for (const [id, data] of cardSets[q]) if (!next.has(id)) next.set(id, before.get(id) ?? { id, ...data });
    for (const [id, data] of cardSets[name]) next.set(id, { id, ...data });
    const added = [], changed = [], removed = [];
    for (const [id, card] of next) {
      const old = before.get(id);
      if (!old) added.push(id);
      else if (JSON.stringify(old) !== JSON.stringify(card)) changed.push(id);
      else next.set(id, old);
    }
    for (const id of before.keys()) if (!next.has(id)) removed.push(id);
    st.cards = next;
    if (!snap.metadata.fromCache) cardDefinitive.add(name);
    st.loaded.cards = cardDefinitive.size === CARD_QUERIES.length;
    if (added.length || changed.length || removed.length || !snap.metadata.fromCache) onChange('cards', { added, changed, removed });
  }

  function start() {
    watch(db.collection('topics'), snap => {
      st.topics = rows(snap).sort((a, b) => a.rank - b.rank);
      if (!snap.metadata.fromCache) st.loaded.topics = true;
      onChange('topics');
    });
    watch(db.doc('settings/main'), snap => {
      st.settings = withDefaults(snap.exists ? snap.data() : {});
      if (!snap.metadata.fromCache) { st.loaded.settings = true; st.settingsExists = snap.exists; }
      onChange('settings');
    });
    const cards = db.collection('cards');
    watch(cards.where('seen', '==', false), s => onCards('unseen', s));
    watch(cards.where('saved', '==', true), s => onCards('saved', s));
    watch(cards.where('inReview', '==', true), s => onCards('review', s));
    watch(cards.where('seen', '==', true).orderBy('lastShownAt', 'asc').limit(80), s => onCards('seen', s));
    watch(cards.where('seen', '==', true).orderBy('seenAt', 'desc').limit(200), s => onCards('recent', s));
    watch(db.collection('runs').orderBy('startedAt', 'desc').limit(5), snap => { st.runs = rows(snap); onChange('runs'); });
    watch(db.collection('requests').where('done', '==', false), snap => { st.openRequests = rows(snap); onChange('requests'); });
  }

  async function attempt(fn) {
    try { return await fn(); } catch (e) {
      if (e?.code !== 'unavailable') throw e;
      await sleep(retryDelay());
      return fn();
    }
  }

  // One write at a time per document; a failed write never blocks the next.
  function write(path, fn, { quiet = [] } = {}) {
    const prev = queues.get(path) || Promise.resolve();
    const run = prev.catch(() => {}).then(() => attempt(fn)).catch(e => {
      if (quiet.includes(e?.code)) return;
      const error = toError(e);
      onError(error);
      throw error;
    });
    queues.set(path, run);
    return run;
  }

  return {
    start,
    stop: () => unsubs.splice(0).forEach(u => u()),
    subscriptionCount: () => unsubs.length,
    state: () => st,

    updateCard: (id, patch) => write(`cards/${id}`, () => db.doc(`cards/${id}`).update(patch)),
    updateTopic: (id, patch) => write(`topics/${id}`, () => db.doc(`topics/${id}`).update(patch)),

    // update when the document exists, so fields only Claude writes survive;
    // set with the defaults only after a definitive read found nothing.
    saveSettings(patch) {
      if (!st.loaded.settings) return Promise.reject(new Error('settings-not-loaded'));
      return write('settings/main', async () => {
        const ref = db.doc('settings/main');
        if (st.settingsExists || settingsWritten) return ref.update(patch);
        await ref.set({ ...DEFAULTS, ...patch });
        settingsWritten = true;
      });
    },

    // rank defaults to last; pass it when adding several before the snapshot arrives.
    addTopic({ id, name, category, custom = false, rank: given }) {
      if (st.topics.some(t => t.id === id)) return Promise.resolve();
      const rank = given ?? st.topics.reduce((m, t) => Math.max(m, t.rank || 0), 0) + 1;
      return write(`topics/${id}`, () => db.doc(`topics/${id}`).set({ name, category: category ?? null, rank, custom: !!custom, addedAt: iso(Date.now()), likedAt: [], lessAt: [] }));
    },
    removeTopic: id => write(`topics/${id}`, () => db.doc(`topics/${id}`).delete()),
    saveTopicOrder(ids) {
      const byId = new Map(st.topics.map(t => [t.id, t]));
      return Promise.all(ids.map((id, i) => (byId.has(id) && byId.get(id).rank !== i + 1 ? write(`topics/${id}`, () => db.doc(`topics/${id}`).update({ rank: i + 1 })) : null)));
    },

    addRequest: ({ cardId, topicId }) => write(`requests/req-${cardId}`, () => db.doc(`requests/req-${cardId}`).set({
      cardId, topicId, note: '', createdAt: iso(Date.now()), done: false, doneAt: null, cancelled: false,
    })),
    cancelRequest: cardId => write(`requests/req-${cardId}`,
      () => db.doc(`requests/req-${cardId}`).update({ done: true, cancelled: true, doneAt: iso(Date.now()) }),
      { quiet: ['invalid_argument'] }),

    getDeep(id) {
      if (!deepCache.has(id)) {
        const p = attempt(() => db.doc(`deep/${id}`).get())
          .then(s => (s.exists ? s.data() : null))
          .catch(() => { deepCache.delete(id); return null; });
        deepCache.set(id, p);
      }
      return deepCache.get(id);
    },
  };
}
