#!/usr/bin/env node
// The night run's helper. Every decision that can be code is made here.
// Inputs are database exports saved with as_file: true (one JSON object per
// line: notice, id, data, version, updatedAt), or plain JSON.
//
//   start    --kind night|backup [--tz Zone]                       -> {runId, startedAt, kind, bounds}
//   check    --settings F --started ISO                            -> {stop: false} or {stop: true, reason}
//   plan     --settings F --topics F --unread F --recent F --requests F -> a plan (stop, or batches)
//   validate BATCH --topics F                                        -> {ok, errors}; exit 1 if not ok
//   ops      BATCH --run ID --topics F [--angles F]... [--requests F] [--out DIR]
//            -> writes one file per document, prints {files, ids, skipped} for db_write_files
//   prune    [--cards F] [--runs F] [--requests F]                   -> {calls: [[db_write ops]], counts}
//   drawings                                                          -> the drawing menu, one `id: fits` line each
//
// Every command takes --now ISO (default: the current time).
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { planRun } from '../app/js/logic/allocation.js';
import { validateCard } from '../app/js/logic/validate.js';
import { pruneCandidates } from '../app/js/logic/prune.js';
import { runKind } from '../app/js/logic/runs.js';
import { buildWriteOps } from './ops.mjs';
import { MENU, SUBJECT_IDS } from '../app/js/art/menu.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const MAX_PER_CALL = 50;
const HOUR_MS = 3600e3, DAY_MS = 864e5;
export const RUN_LIMIT_MS = 60 * 60e3;

class UsageError extends Error {}

const { values: opt, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    kind: { type: 'string' }, tz: { type: 'string' }, now: { type: 'string' }, run: { type: 'string' }, out: { type: 'string' }, started: { type: 'string' },
    settings: { type: 'string' }, topics: { type: 'string' }, unread: { type: 'string' }, recent: { type: 'string' },
    requests: { type: 'string' }, cards: { type: 'string' }, runs: { type: 'string' }, angles: { type: 'string', multiple: true },
  },
});

function nowMs() {
  if (!opt.now) return Date.now();
  const t = Date.parse(opt.now);
  if (Number.isNaN(t)) throw new UsageError(`--now is not a date: ${opt.now}`);
  return t;
}

// Reads an export: JSON lines from as_file, or one JSON value. Missing flag: empty.
function readDocs(path) {
  if (!path) return [];
  if (!existsSync(path)) throw new UsageError(`file not found: ${path}`);
  const text = readFileSync(path, 'utf8').trim();
  if (!text) return [];
  const norm = o => (o && typeof o === 'object' && 'data' in o ? { id: o.id, data: o.data, version: o.version } : { id: o?.id, data: o, version: undefined });
  try {
    const whole = JSON.parse(text);
    return (Array.isArray(whole) ? whole : [whole]).map(norm);
  } catch { /* JSON lines */ }
  return text.split('\n').filter(l => l.trim()).map(l => {
    try { return norm(JSON.parse(l)); } catch { throw new UsageError(`not JSON in ${path}: ${l.slice(0, 80)}`); }
  });
}

const objects = path => readDocs(path).map(d => ({ id: d.id, ...d.data }));
const iso = ms => new Date(ms).toISOString();

// The settings document, or a usage error: never run on defaults when the read failed.
function settingsDoc() {
  const doc = readDocs(opt.settings)[0]?.data;
  if (!doc || typeof doc !== 'object') throw new UsageError(`no settings document in ${opt.settings}`);
  return doc;
}
const topicIds = () => objects(opt.topics).map(t => t.id);

function readBatch() {
  const file = positionals[1];
  if (!file) throw new UsageError('give the batch file');
  if (!existsSync(file)) throw new UsageError(`file not found: ${file}`);
  const batch = JSON.parse(readFileSync(file, 'utf8'));
  if (!Array.isArray(batch.cards) || batch.cards.length === 0) throw new UsageError('the batch has no cards');
  return batch;
}

function checkBatch(cards) {
  const ids = topicIds(), errors = {};
  cards.forEach((c, i) => { const e = validateCard(c, { topicIds: ids }); if (e.length) errors[i] = e; });
  return { ok: Object.keys(errors).length === 0, errors };
}

const chunks = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));

const commands = {
  start() {
    if (!['night', 'backup'].includes(opt.kind)) throw new UsageError('--kind must be night or backup');
    const now = nowMs(), startedAt = new Date(now).toISOString();
    const runId = `run-${startedAt.slice(0, 10).replace(/-/g, '')}-${startedAt.slice(11, 16).replace(':', '')}`;
    // Query bounds, so the run never computes a time itself.
    const bounds = { recent: iso(now - 6 * HOUR_MS), oldCards: iso(now - 2 * DAY_MS), oldRuns: iso(now - 90 * DAY_MS), oldRequests: iso(now - 30 * DAY_MS) };
    return { runId, startedAt, kind: runKind(opt.kind, now, opt.tz || null), bounds };
  },
  // Between batches: stop when paused, when the run has taken an hour, or when settings could not be read.
  check() {
    const started = Date.parse(opt.started ?? '');
    if (Number.isNaN(started)) throw new UsageError('--started must be the run\'s startedAt');
    const doc = readDocs(opt.settings)[0]?.data;
    if (!doc || typeof doc !== 'object') return { stop: true, reason: 'no-settings' };
    const now = nowMs(), until = Date.parse(doc.pausedUntil ?? '');
    if (!Number.isNaN(until) && until > now) return { stop: true, reason: 'paused' };
    if (now - started > RUN_LIMIT_MS) return { stop: true, reason: 'time-up' };
    return { stop: false };
  },
  plan() {
    return planRun({
      now: nowMs(),
      settings: opt.settings ? settingsDoc() : {},
      topics: objects(opt.topics),
      unreadCards: objects(opt.unread).filter(c => !c.seen),
      recentCards: objects(opt.recent),
      openRequests: objects(opt.requests).filter(r => !r.done && !r.cancelled),
    });
  },
  validate() {
    const result = checkBatch(readBatch().cards);
    if (!result.ok) process.exitCode = 1;
    return result;
  },
  ops() {
    if (!opt.run) throw new UsageError('--run is required');
    const { cards } = readBatch();
    const check = checkBatch(cards);
    if (!check.ok) { process.exitCode = 1; return check; }
    const angles = {};
    for (const f of opt.angles || []) for (const d of readDocs(f)) angles[d.data.topicId ?? d.id] = { version: d.version, items: d.data.items };
    const requests = Object.fromEntries(readDocs(opt.requests).map(d => [d.id, { version: d.version }]));
    const { ops, ids, skipped } = buildWriteOps({ runId: opt.run, now: nowMs(), cards, angles, requests });
    if (ops.length > MAX_PER_CALL) throw new UsageError(`${ops.length} writes: split the batch`);
    const out = resolve(opt.out || join(HERE, 'out', opt.run));
    mkdirSync(out, { recursive: true });
    const files = ops.map(o => {
      const file_path = join(out, o.path.replace(/\//g, '__') + '.json');
      writeFileSync(file_path, JSON.stringify(o.data));
      return { op: o.op, path: o.path, file_path, ...(o.ifVersion !== undefined ? { ifVersion: o.ifVersion } : {}) };
    });
    return { files, ids, skipped };
  },
  prune() {
    const versions = {};
    const load = (flag, kind) => readDocs(flag).map(d => { versions[`${kind}/${d.id}`] = d.version; return { id: d.id, ...d.data }; });
    const c = pruneCandidates({ now: nowMs(), cards: load(opt.cards, 'cards'), runs: load(opt.runs, 'runs'), requests: load(opt.requests, 'requests') });
    const del = (kind, id) => ({ op: 'delete', path: `${kind}/${id}`, ifVersion: versions[`${kind}/${id}`] });
    const ops = [
      ...c.cards.flatMap(id => [del('cards', id), { op: 'delete', path: `deep/${id}`, ifVersion: 1 }]),
      ...c.runs.map(id => del('runs', id)),
      ...c.requests.map(id => del('requests', id)),
    ];
    return { calls: chunks(ops, MAX_PER_CALL), counts: { cards: c.cards.length, runs: c.runs.length, requests: c.requests.length } };
  },
  drawings() {
    return MENU.filter(m => SUBJECT_IDS.includes(m.id)).map(m => `${m.id}: ${m.fits}`).join('\n');
  },
};

try {
  const cmd = commands[positionals[0]];
  if (!cmd) throw new UsageError(`unknown command: ${positionals[0] ?? '(none)'}. Use start, check, plan, validate, ops, prune or drawings.`);
  const out = cmd();
  process.stdout.write((typeof out === 'string' ? out : JSON.stringify(out)) + '\n');
} catch (e) {
  process.stderr.write(`${e instanceof UsageError ? '' : 'error: '}${e.message}\n`);
  process.exitCode = 1;
}
