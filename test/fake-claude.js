// Browser module, injected by dev/serve.mjs before the app's main.js:
// window.claude backed by the in-memory fake db.
//   window.__SEED__  path -> document body    window.__NODB__  use('db') resolves null
//   window.__DELAY__ delay before every read (ms)
import { createFakeDb } from './fake-db.js';

const db = window.__NODB__ ? null : createFakeDb({ seed: window.__SEED__ || {}, delayMs: window.__DELAY__ || 0 });
window.__fakeDb = db;
window.claude = { use: async name => (name === 'db' ? db : null) };
