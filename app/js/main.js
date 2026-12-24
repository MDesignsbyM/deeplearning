// Boot: connect storage, show a message while it loads, then the right screen.
import { createStore } from './store.js';
import { $ } from './util.js';
import { screens } from './screens.js';
import './ui/feed.js';
import './ui/settings.js';
import './ui/saved.js';
import './ui/placeholders.js';

const LOAD_TIMEOUT_MS = globalThis.__FEED_TEST__?.loadTimeoutMs ?? 10000;
const NOTICES = {
  nodb: ["Storage isn't available here.", 'Open this page signed in to Claude.'],
  unreachable: ["Can't reach your cards yet.", "They'll appear when the connection is back."],
};
const ERRORS = {
  quota_exceeded: 'Storage is full. Remove some saved cards.',
  resource_exhausted: 'Too many changes at once. Try again in a moment.',
};

const root = $('#app');
const listeners = new Set();
let store = null, current = null, routed = false, toastTimer = 0, loadTimer = 0;

function setScreen(el) {
  root.querySelector(':scope > .screen')?.remove();
  root.prepend(el);
}

function notice(kind) {
  if (routed) return;
  const [title, text] = NOTICES[kind];
  const el = document.createElement('section');
  el.className = 'screen notice';
  el.setAttribute('role', 'status');
  el.innerHTML = '<div><h1></h1><p></p></div>';
  el.querySelector('h1').textContent = title;
  el.querySelector('p').textContent = text;
  setScreen(el);
}

export function toast(text) {
  const el = $('#toast');
  el.textContent = text;
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), 2600);
}

function teardown() {
  if (!current) return;
  current.def.unmount?.();
  for (const fn of current.own) listeners.delete(fn);
  current = null;
}

export function show(name, opts = {}) {
  const def = screens.get(name);
  if (!def) throw new Error(`no screen named ${name}`);
  teardown();
  const el = document.createElement('section');
  el.className = 'screen';
  el.dataset.screen = name;
  setScreen(el);
  const own = new Set();
  current = { name, def, own };
  def.mount(el, {
    store, show, toast, opts, now: () => Date.now(),
    listen(fn) { own.add(fn); listeners.add(fn); return () => { own.delete(fn); listeners.delete(fn); }; },
  });
}

export const app = { show };

function route() {
  const s = store.state();
  if (routed || !s.loaded.settings || !s.loaded.topics) return;
  if (s.settings.onboarded && !s.loaded.cards) return;
  routed = true;
  clearTimeout(loadTimer);
  if (s.settings.onboarded) show('feed');
  else show('browse', { mode: 'onboarding' });
}

function onChange(kind, detail) {
  if (!routed) return route();
  for (const fn of [...listeners]) {
    try { fn(kind, detail); } catch (e) { console.warn('screen update failed', e); }
  }
}

function onError(e) {
  if (!routed) return notice('unreachable');
  toast(ERRORS[e.code] || "Couldn't save that. Try again.");
}

async function boot() {
  loadTimer = setTimeout(() => notice('unreachable'), LOAD_TIMEOUT_MS);
  let db = null;
  try { db = await window.claude?.use?.('db'); } catch { db = null; }
  if (!db) { clearTimeout(loadTimer); return notice('nodb'); }
  store = createStore(db, { onChange, onError });
  store.start();
}

boot();
