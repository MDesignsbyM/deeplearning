import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runKind, formatRun } from '../../app/js/logic/runs.js';

test('runKind', () => {
  assert.equal(runKind('night', Date.parse('2026-12-25T06:07:00Z'), 'America/New_York'), 'night');   // 01:07 local
  assert.equal(runKind('night', Date.parse('2026-12-25T17:00:00Z'), 'America/New_York'), 'manual');  // 12:00 local
  assert.equal(runKind('night', Date.parse('2026-12-26T04:30:00Z'), 'America/New_York'), 'manual');  // 23:30 local
  assert.equal(runKind('backup', Date.parse('2026-12-25T17:00:00Z'), 'America/New_York'), 'backup');
  assert.equal(runKind('night', Date.parse('2026-12-25T17:00:00Z'), null), 'night');
});

test('formatRun', () => {
  const now = Date.parse('2026-12-25T08:00:00Z');
  const night = '2026-12-25T01:07:00.000Z';
  assert.equal(formatRun({ status: 'cap-reached', cardsWritten: 28, startedAt: night }, now), 'Last night: 28 cards, stopped: cap reached');
  assert.equal(formatRun({ status: 'done', cardsWritten: 1, startedAt: night, kind: 'backup' }, now), 'Last night: 1 card');
  assert.equal(formatRun({ status: 'paused', cardsWritten: 0, startedAt: night }, now), 'Last night: paused');
  assert.equal(formatRun({ status: 'pile-full', cardsWritten: 0, startedAt: night }, now), 'Last night: pile was full');
  assert.equal(formatRun({ status: 'failed', cardsWritten: 4, startedAt: night }, now), 'Last night: 4 cards, then failed');
  assert.equal(formatRun({ status: 'done', cardsWritten: 5, startedAt: '2026-12-25T07:00:00.000Z', kind: 'manual' }, now), 'Last run: 5 cards');
  assert.equal(formatRun({ status: 'done', cardsWritten: 12, startedAt: '2026-12-22T12:00:00.000Z' }, now), 'Dec 22: 12 cards');
  assert.equal(formatRun({ status: 'running', startedAt: night }, now), 'Last run stopped early');
  assert.equal(formatRun({ status: 'running', startedAt: '2026-12-25T07:50:00.000Z' }, now), 'Researching now');
  assert.equal(formatRun(null, now), 'No research run yet');
});

test('formatRun names a run stopped by the time limit', () => {
  const now = Date.parse('2026-12-25T08:00:00Z');
  assert.equal(formatRun({ status: 'time-up', cardsWritten: 12, startedAt: '2026-12-24T23:07:00.000Z', kind: 'night' }, now), 'Last night: 12 cards, stopped: time limit');
});
