// The feed screen: header (unread pill, settings) over the scroll or swipe feed (settings.feedMode).
import { registerScreen } from '../screens.js';
import { mountScroll } from './feed-scroll.js';
import { mountSwipe } from './feed-swipe.js';
import { svg } from './icons.js';

let view = null, onVisibility = null;
// Back after this long in the background, the feed is rebuilt: what arrived meanwhile gets mixed by topic.
const AWAY_MS = globalThis.__FEED_TEST__?.awayMs ?? 30 * 60e3;

registerScreen('feed', {
  mount(root, ctx) {
    root.classList.add('feed');
    root.setAttribute('aria-label', 'Cards');
    root.innerHTML = `<div class="fhead"><span class="pill glass" aria-live="polite"></span><button class="gear glass" aria-label="Settings">${svg('sliders')}</button></div>`;
    const pill = root.querySelector('.pill');
    root.querySelector('.gear').addEventListener('click', () => ctx.show('settings'));
    let mode = null;
    const mountMode = () => {
      mode = ctx.store.state().settings.feedMode === 'swipe' ? 'swipe' : 'scroll';
      view?.unmount();
      root.querySelector(':scope > .snap, :scope > .swipe')?.remove();
      view = (mode === 'swipe' ? mountSwipe : mountScroll)(root, ctx);
    };
    mountMode();
    const counts = () => { const n = view.unread(); pill.textContent = n ? `${n} unread` : 'All read'; };
    root.addEventListener('feed:counts', counts);
    counts();
    let hiddenAt = null;
    onVisibility = () => {
      if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); return; }
      if (hiddenAt !== null && Date.now() - hiddenAt >= AWAY_MS) { mountMode(); counts(); }
      hiddenAt = null;
    };
    document.addEventListener('visibilitychange', onVisibility);
    ctx.listen((kind, detail) => {
      if (kind === 'cards') {
        detail.changed.forEach(id => view.patch(id));
        const s = ctx.store.state(), listed = new Set(s.topics.map(t => t.id));
        view.append(detail.added.filter(id => { const c = s.cards.get(id); return c && !c.seen && listed.has(c.topicId); }));
        counts();
      }
      if (kind === 'topics') { view.dropUnlisted(); counts(); }
      if (kind === 'settings' && (ctx.store.state().settings.feedMode === 'swipe' ? 'swipe' : 'scroll') !== mode) { mountMode(); counts(); }
    });
  },
  unmount() {
    if (onVisibility) document.removeEventListener('visibilitychange', onVisibility);
    onVisibility = null;
    view?.unmount(); view = null;
  },
});
