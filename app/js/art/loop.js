// One animation loop for the card on screen (design 7.4): each frame moves only current()'s drawing.
// The chain ends as soon as active() is false (Reduce Motion, sheet open, app in the background); kick() restarts it.
import { A } from './motion.js';

export function createArtLoop({ current, active }) {
  let raf = 0;
  const frame = t => {
    raf = 0;
    if (!active()) return;
    const el = current();
    if (el) A[el.dataset.d]?.(el, t);
    if (window.__FEED_TEST__?.countFrames) window.__artFrames = (window.__artFrames || 0) + 1;
    raf = requestAnimationFrame(frame);
  };
  return {
    kick() { if (!raf && active()) raf = requestAnimationFrame(frame); },
    stop() { cancelAnimationFrame(raf); raf = 0; },
  };
}
