import { test } from 'node:test';
import assert from 'node:assert/strict';
import { markStates } from '../../app/js/ui/topics.js';

test('one mark per card of the goal: ready, coming tonight, then waiting', () => {
  assert.deepEqual(markStates(3, 2, 6), ['r', 'r', 'r', 'n', 'n', 'w']);
  assert.deepEqual(markStates(0, 0, 2), ['w', 'w']);
  assert.deepEqual(markStates(1, 5, 3), ['r', 'n', 'n']);
});

test('ready cards past the goal never add marks', () => {
  assert.deepEqual(markStates(8, 0, 8), Array(8).fill('r'));
  assert.deepEqual(markStates(10, 1, 8), Array(8).fill('r'));
});
