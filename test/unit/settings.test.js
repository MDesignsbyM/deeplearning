import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULTS, withDefaults, isPaused, pauseFor24h, remainingMs, formatRemaining } from '../../app/js/logic/settings.js';

const T0 = Date.parse('2026-12-25T09:00:00Z');

test('withDefaults keeps stored values and fills the rest', () => {
  assert.deepEqual(withDefaults(), DEFAULTS);
  const s = withDefaults({ nightlyCap: 10, taskUrl: 'https://claude.ai/code/routines/trig_x' });
  assert.equal(s.nightlyCap, 10);
  assert.equal(s.pileTarget, 120);
  assert.equal(s.taskUrl, 'https://claude.ai/code/routines/trig_x');
});

test('defaults match the spec', () => {
  assert.deepEqual(DEFAULTS, { feedMode: 'scroll', pileTarget: 120, nightlyCap: 30, pausedUntil: null, onboarded: false, taskUrl: null, timeZone: null });
});

test('pause', () => {
  assert.equal(isPaused({ pausedUntil: '2026-12-25T10:00:00.000Z' }, T0), true);
  assert.equal(isPaused({ pausedUntil: '2026-12-25T08:00:00.000Z' }, T0), false);
  assert.equal(isPaused({ pausedUntil: null }, T0), false);
  assert.equal(isPaused({ pausedUntil: 'x' }, T0), false);
  assert.equal(pauseFor24h(T0), '2026-12-26T09:00:00.000Z');
});

test('remaining time', () => {
  assert.equal(remainingMs({ pausedUntil: '2026-12-25T10:00:00.000Z' }, T0), 3600e3);
  assert.equal(remainingMs({ pausedUntil: '2026-12-25T08:00:00.000Z' }, T0), 0);
  assert.equal(remainingMs({ pausedUntil: null }, T0), 0);
  assert.equal(formatRemaining(23 * 3600e3 + 12 * 60e3), '23 h 12 min');
  assert.equal(formatRemaining(23 * 3600e3 + 59 * 60e3 + 55e3), '23 h 59 min');
  assert.equal(formatRemaining(5 * 60e3), '5 min');
  assert.equal(formatRemaining(30e3), 'less than a minute');
});
