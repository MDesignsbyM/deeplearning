import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MENU, GENERAL_IDS, SUBJECT_IDS, HISTORY_IDS, isDrawingValue, subjectOrNone } from '../../app/js/art/menu.js';

test('the menu holds the 59 approved drawings, ids unique (owner, 2026-12-25: keep all)', () => {
  assert.equal(MENU.length, 59);
  assert.equal(new Set(MENU.map(m => m.id)).size, 59);
  assert.ok(Object.isFrozen(MENU));
  for (const m of MENU) { assert.match(m.id, /^[a-z]+$/); assert.ok(m.name && m.group, m.id); }
});

test('47 subject drawings, 12 general backdrops, 5 history drawings', () => {
  assert.equal(SUBJECT_IDS.length, 47);
  assert.deepEqual(GENERAL_IDS, ['orbs', 'coil', 'folds', 'topo', 'halftone', 'moire', 'chrome', 'bands', 'glass', 'ribbon', 'cubes', 'dunes']);
  assert.deepEqual(HISTORY_IDS, ['stamp', 'timeline', 'engraving', 'map', 'column']);
  for (const id of HISTORY_IDS) assert.ok(SUBJECT_IDS.includes(id), id);
  for (const id of GENERAL_IDS) assert.ok(!SUBJECT_IDS.includes(id), id);
});

test('every subject says what it fits, with no long dash', () => {
  for (const m of MENU.filter(m => SUBJECT_IDS.includes(m.id))) {
    assert.ok(m.fits.trim().length > 0, m.id);
    assert.doesNotMatch(m.fits, /\u2014/, m.id);
  }
});

test('a stored drawing is a subject id or "none"', () => {
  assert.equal(isDrawingValue('tokens'), true);
  assert.equal(isDrawingValue('none'), true);
  assert.equal(isDrawingValue('orbs'), false);
  assert.equal(isDrawingValue('rocket'), false);
  assert.equal(isDrawingValue(undefined), false);
  assert.equal(isDrawingValue(5), false);
  assert.equal(subjectOrNone('tokens'), 'tokens');
  for (const v of ['none', 'orbs', 'rocket', undefined, 5, null]) assert.equal(subjectOrNone(v), 'none');
});
