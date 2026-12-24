// An in-memory stand-in for the artifact's `db` capability, for tests.
// Follows the documented semantics (runtime contract 0.2.111): even/odd path
// parity, set replaces, update merges nested objects and fails on a missing
// document, queries order by id unless orderBy (missing fields last),
// snapshots arrive asynchronously with frozen data. Browser- and Node-safe.
const clone = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
function freeze(v) {
  if (v && typeof v === 'object') { Object.values(v).forEach(freeze); Object.freeze(v); }
  return v;
}
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
function merge(base, patch) {
  const out = { ...base };
  for (const [k, v] of Object.entries(patch)) out[k] = isObj(v) && isObj(base[k]) ? merge(base[k], v) : clone(v);
  return out;
}
const META = Object.freeze({ fromCache: false, hasPendingWrites: false });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const err = (code, message = code) => ({ code, message });

function segments(path, wantEven) {
  const parts = String(path).split('/');
  if (parts.some(p => !p || !/^[A-Za-z0-9_\-.~:@+]+$/.test(p) || p === '.' || p === '..')) throw new TypeError(`bad path: ${path}`);
  if ((parts.length % 2 === 0) !== wantEven) throw new TypeError(`${wantEven ? 'document' : 'collection'} path needs an ${wantEven ? 'even' : 'odd'} number of segments: ${path} has ${parts.length}`);
  return parts;
}
const parentOf = path => path.split('/').slice(0, -1).join('/');
const lastOf = path => path.split('/').at(-1);

function matches(data, { field, op, value }) {
  if (!(field in data)) return false;
  const v = data[field];
  switch (op) {
    case '==': return v === value;
    case '!=': return v !== value;
    case '<': return v < value;
    case '<=': return v <= value;
    case '>': return v > value;
    case '>=': return v >= value;
    case 'in': return value.includes(v);
    case 'not-in': return !value.includes(v);
    case 'array-contains': return Array.isArray(v) && v.includes(value);
    default: throw err('invalid_argument', `unknown operator ${op}`);
  }
}

export function createFakeDb({ seed = {}, delayMs = 0, writeMs = 5 } = {}) {
  const docs = new Map();
  for (const [p, d] of Object.entries(seed)) docs.set(p, { data: freeze(clone(d)) });
  const listeners = new Set();
  const inflight = new Map(), maxInflight = new Map(), failures = new Map(), log = [];

  const docSnap = path => {
    const rec = docs.get(path);
    return { id: lastOf(path), exists: !!rec, data: () => rec?.data, metadata: META };
  };

  function run(q) {
    let rows = [...docs.entries()].filter(([p]) => parentOf(p) === q.coll).map(([p, r]) => ({ id: lastOf(p), path: p, data: r.data }));
    for (const f of q.filters) rows = rows.filter(r => matches(r.data, f));
    rows.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    if (q.order) {
      const { field, dir } = q.order, sign = dir === 'desc' ? -1 : 1;
      rows.sort((a, b) => {
        const ha = field in a.data, hb = field in b.data;
        if (!ha || !hb) return ha === hb ? 0 : ha ? -1 : 1;
        const x = a.data[field], y = b.data[field];
        return x < y ? -sign : x > y ? sign : 0;
      });
    }
    return q.lim ? rows.slice(0, q.lim) : rows;
  }

  function querySnap(rows, prev) {
    const snapDocs = rows.map(r => ({ id: r.id, exists: true, data: () => r.data, metadata: META }));
    const changes = [];
    const prevIdx = new Map((prev || []).map((r, i) => [r.id, i]));
    const newIdx = new Map(rows.map((r, i) => [r.id, i]));
    (prev || []).forEach((r, i) => { if (!newIdx.has(r.id)) changes.push({ type: 'removed', doc: { id: r.id, exists: true, data: () => r.data, metadata: META }, oldIndex: i, newIndex: -1 }); });
    rows.forEach((r, i) => {
      if (!prevIdx.has(r.id)) changes.push({ type: 'added', doc: snapDocs[i], oldIndex: -1, newIndex: i });
      else if (prev[prevIdx.get(r.id)].data !== r.data) changes.push({ type: 'modified', doc: snapDocs[i], oldIndex: prevIdx.get(r.id), newIndex: i });
    });
    return { docs: snapDocs, size: snapDocs.length, empty: snapDocs.length === 0, docChanges: () => changes, metadata: META };
  }

  function deliver(l) {
    if (!l.active) return;
    if (l.path) {
      const data = docs.get(l.path)?.data;
      if (l.started && data === l.last) return;
      l.started = true; l.last = data;
      l.next(docSnap(l.path));
    } else {
      const rows = run(l.q);
      const same = l.started && rows.length === l.last.length && rows.every((r, i) => r.id === l.last[i].id && r.data === l.last[i].data);
      if (same) return;
      const snap = querySnap(rows, l.started ? l.last : null);
      l.started = true; l.last = rows;
      l.next(snap);
    }
  }
  const notify = () => setTimeout(() => listeners.forEach(l => l.ready && deliver(l)), 0);

  function subscribe(spec, next, error) {
    const l = { ...spec, next, error, active: true, ready: false, started: false, last: null };
    listeners.add(l);
    setTimeout(() => { l.ready = true; try { deliver(l); } catch (e) { l.active = false; error?.(e); } }, delayMs);
    return () => { l.active = false; listeners.delete(l); };
  }

  function takeFailure(path) {
    const code = failures.get(path);
    if (code) { failures.delete(path); throw err(code); }
  }

  async function write(path, apply) {
    inflight.set(path, (inflight.get(path) || 0) + 1);
    maxInflight.set(path, Math.max(maxInflight.get(path) || 0, inflight.get(path)));
    try {
      await sleep(writeMs);
      takeFailure(path);
      apply();
      log.push(path);
      notify();
    } finally {
      inflight.set(path, inflight.get(path) - 1);
    }
  }

  function query(coll, q = { coll, filters: [], order: null, lim: null }) {
    return {
      where: (field, op, value) => {
        if (q.filters.length >= 10) throw err('invalid_argument', 'too many filters');
        return query(coll, { ...q, filters: [...q.filters, { field, op, value }] });
      },
      orderBy: (field, dir = 'asc') => query(coll, { ...q, order: { field, dir } }),
      limit: n => query(coll, { ...q, lim: n }),
      get: async () => { await sleep(delayMs); return querySnap(run(q), null); },
      onSnapshot: (next, error) => subscribe({ q }, next, error),
    };
  }

  function docRef(path) {
    segments(path, true);
    return {
      id: lastOf(path), path,
      get: async () => { await sleep(delayMs); takeFailure(path); return docSnap(path); },
      set: data => write(path, () => docs.set(path, { data: freeze(clone(data)) })),
      update: data => write(path, () => {
        const rec = docs.get(path);
        if (!rec) throw err('invalid_argument', `no document at ${path} to update`);
        docs.set(path, { data: freeze(merge(rec.data, data)) });
      }),
      delete: () => write(path, () => docs.delete(path)),
      onSnapshot: (next, error) => subscribe({ path }, next, error),
      collection: sub => collectionRef(`${path}/${sub}`),
    };
  }

  function collectionRef(path) {
    segments(path, false);
    return {
      ...query(path), path,
      doc: (id = Math.random().toString(36).slice(2, 12)) => docRef(`${path}/${id}`),
      add: async data => { const ref = docRef(`${path}/${Math.random().toString(36).slice(2, 12)}`); await ref.set(data); return ref; },
    };
  }

  return {
    doc: docRef,
    collection: collectionRef,
    _dump: () => Object.fromEntries([...docs.entries()].map(([p, r]) => [p, clone(r.data)])),
    _write: (path, data) => { docs.set(path, { data: freeze(clone(data)) }); notify(); },
    _failNext: (path, code) => failures.set(path, code),
    _maxConcurrentWrites: path => maxInflight.get(path) || 0,
    _writes: () => [...log],
  };
}
