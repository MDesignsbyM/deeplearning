import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const good = JSON.parse(readFileSync('test/fixtures/good-card.json', 'utf8'));
const F = 'test/fixtures/plan/';
const run = args => execFileSync('node', ['research/cli.mjs', ...args], { encoding: 'utf8' });
const fail = args => { try { run(args); } catch (e) { return { status: e.status, out: e.stdout, err: e.stderr }; } assert.fail('expected exit 1'); };
const planArgs = ['--settings', F + 'settings.jsonl', '--topics', F + 'topics.jsonl', '--unread', F + 'unread.jsonl',
  '--recent', F + 'recent.jsonl', '--requests', F + 'requests.jsonl', '--now', '2026-12-25T01:07:00Z'];
const tmp = () => mkdtempSync(join(tmpdir(), 'cli-'));

test('start prints a run id and kind', () => {
  const r = JSON.parse(run(['start', '--kind', 'night', '--tz', 'Europe/Paris', '--now', '2026-12-25T00:07:00Z']));
  assert.deepEqual(r, { runId: 'run-20261225-0007', startedAt: '2026-12-25T00:07:00.000Z', kind: 'night', bounds: {
    recent: '2026-12-24T18:07:00.000Z', oldCards: '2026-12-23T00:07:00.000Z', oldRuns: '2026-09-26T00:07:00.000Z', oldRequests: '2026-11-25T00:07:00.000Z' } });
  assert.match(JSON.parse(run(['start', '--kind', 'backup'])).runId, /^run-\d{8}-\d{4}$/);
});

test('plan reads database exports', () => {
  const p = JSON.parse(run(['plan', ...planArgs]));
  assert.equal(p.action, 'research'); assert.equal(p.total, 30);
  assert.deepEqual(p.batches.find(b => b.topicId === 'economics').requestIds, ['req-economics-1']);
});

test('plan refuses a path that does not exist', () => {
  const r = fail(['plan', '--topics', F + 'nope.jsonl']);
  assert.equal(r.status, 1); assert.match(r.err, /nope\.jsonl/);
});

test('validate exits 1 on a bad card', () => {
  const d = tmp(); const b = join(d, 'batch.json');
  writeFileSync(b, JSON.stringify({ cards: [{ ...good, title: 'x'.repeat(71) }, good] }));
  const r = fail(['validate', b, '--topics', F + 'topics.jsonl']);
  assert.equal(r.status, 1); assert.deepEqual(JSON.parse(r.out), { ok: false, errors: { 0: ['title-length'] } });
  writeFileSync(b, JSON.stringify({ cards: [good] }));
  assert.deepEqual(JSON.parse(run(['validate', b, '--topics', F + 'topics.jsonl'])), { ok: true, errors: {} });
});

test('ops writes one file per document and prints the db_write_files list', () => {
  const d = tmp(), out = join(d, 'out'), b = join(d, 'batch.json');
  writeFileSync(b, JSON.stringify({ cards: [{ ...good, requestId: 'req-economics-1', topicId: 'economics' }] }));
  const r = JSON.parse(run(['ops', b, '--run', 'run-20261225-0107', '--topics', F + 'topics.jsonl', '--requests', F + 'requests.jsonl',
    '--out', out, '--now', '2026-12-25T01:20:05Z']));
  assert.deepEqual(r.ids, ['economics-20261225012005-00']);
  assert.deepEqual(r.files.map(f => [f.op, f.path, f.ifVersion]), [
    ['set', 'cards/economics-20261225012005-00', undefined], ['set', 'deep/economics-20261225012005-00', undefined],
    ['set', 'angles/economics', undefined], ['update', 'requests/req-economics-1', 2]]);
  for (const f of r.files) assert.ok(existsSync(f.file_path), f.file_path);
  assert.equal(JSON.parse(readFileSync(r.files[1].file_path, 'utf8')).sources.length, 2);
});

test('ops refuses an invalid batch', () => {
  const d = tmp(), b = join(d, 'batch.json');
  writeFileSync(b, JSON.stringify({ cards: [{ ...good, hook: 'a \u2014 b' }] }));
  const r = fail(['ops', b, '--run', 'run-x', '--topics', F + 'topics.jsonl', '--out', join(d, 'o')]);
  assert.equal(r.status, 1); assert.deepEqual(JSON.parse(r.out).errors, { 0: ['dash'] });
  assert.equal(existsSync(join(d, 'o')), false);
});

test('prune prints delete calls with versions', () => {
  const d = tmp(), c = join(d, 'cards.jsonl');
  writeFileSync(c, JSON.stringify({ notice: 'n', id: 'old1', data: { seen: true, seenAt: '2026-10-01T00:00:00.000Z' }, version: 4 }) + '\n');
  const r = JSON.parse(run(['prune', '--cards', c, '--now', '2026-12-25T01:30:00Z']));
  assert.deepEqual(r.calls, [[{ op: 'delete', path: 'cards/old1', ifVersion: 4 }, { op: 'delete', path: 'deep/old1', ifVersion: 1 }]]);
  assert.deepEqual(r.counts, { cards: 1, runs: 0, requests: 0 });
});

// Final review: a stuck run had no stop, and the pause check printed a stop the model had to ignore.
test('check goes on, or stops when paused, after 60 minutes, or without settings', () => {
  const d = tmp(), sf = join(d, 's.jsonl'), empty = join(d, 'e.jsonl');
  writeFileSync(empty, '');
  const settings = pausedUntil => writeFileSync(sf, JSON.stringify({ notice: 'n', id: 'main', data: { pausedUntil }, version: 3 }) + '\n');
  const check = (file, now) => JSON.parse(run(['check', '--settings', file, '--started', '2026-12-25T01:07:00.000Z', '--now', now]));
  settings(null);
  assert.deepEqual(check(sf, '2026-12-25T02:06:00Z'), { stop: false });
  assert.deepEqual(check(sf, '2026-12-25T02:08:00Z'), { stop: true, reason: 'time-up' });
  settings('2026-12-25T20:00:00.000Z');
  assert.deepEqual(check(sf, '2026-12-25T01:30:00Z'), { stop: true, reason: 'paused' });
  assert.deepEqual(check(empty, '2026-12-25T01:30:00Z'), { stop: true, reason: 'no-settings' });
  assert.equal(fail(['check', '--settings', sf]).status, 1, '--started is required');
});

test('plan refuses a settings file with no document instead of using defaults', () => {
  const d = tmp(), empty = join(d, 'e.jsonl');
  writeFileSync(empty, '');
  const args = [...planArgs]; args[1] = empty;
  assert.equal(fail(['plan', ...args]).status, 1);
});

test('drawings prints the 47 subject drawings the run picks from, one per line (aesthetic pass)', () => {
  const lines = run(['drawings']).trim().split('\n');
  assert.equal(lines.length, 47);
  for (const l of lines) assert.match(l, /^[a-z]+: \S/);
  assert.equal(lines[0], 'digits: Numbers, results, benchmarks');
  const general = ['orbs', 'coil', 'folds', 'topo', 'halftone', 'moire', 'chrome', 'bands', 'glass', 'ribbon', 'cubes', 'dunes'];
  for (const l of lines) assert.ok(!general.includes(l.split(':')[0]), l);
  assert.match(fail(['nope']).err, /drawings/);
});
