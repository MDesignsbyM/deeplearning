import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createArtLoop } from '../../app/js/art/loop.js';

// Final review: the loop asked for a frame forever on drawings that have no motion of their own.
test('the loop stops on a drawing with no motion function, keeps waiting while no drawing is ready, and kick restarts it', () => {
  const frames = [];
  globalThis.window ??= globalThis;
  globalThis.requestAnimationFrame = fn => frames.push(fn);
  globalThis.cancelAnimationFrame = () => {};
  let el = { dataset: { d: 'grid-not-a-motion-drawing' } };
  const loop = createArtLoop({ current: () => el, active: () => true });
  loop.kick();
  assert.equal(frames.length, 1);
  frames.shift()(0);
  assert.equal(frames.length, 0, 'no next frame for a still drawing');
  el = null;
  loop.kick();
  frames.shift()(16);
  assert.equal(frames.length, 1, 'with no drawing ready yet, it keeps waiting for one');
});
