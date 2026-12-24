// The feed screen: header (unread pill, settings) over the scroll feed.
import { registerScreen } from '../screens.js';
import { mountScroll } from './feed-scroll.js';
import { svg } from './icons.js';

let view = null;

registerScreen('feed', {
  mount(root, ctx) {
    root.classList.add('feed');
    root.setAttribute('aria-label', 'Cards');
    root.innerHTML = `<div class="fhead"><span class="pill" aria-live="polite"></span><button class="gear" aria-label="Settings">${svg('sliders')}</button></div>`;
    const pill = root.querySelector('.pill');
    root.querySelector('.gear').addEventListener('click', () => ctx.show('settings'));
    view = mountScroll(root, ctx);
    const counts = () => { const n = view.unread(); pill.textContent = n ? `${n} unread` : 'All read'; };
    root.addEventListener('feed:counts', counts);
    counts();
    ctx.listen((kind, detail) => {
      if (kind === 'cards') {
        detail.changed.forEach(id => view.patch(id));
        const s = ctx.store.state(), listed = new Set(s.topics.map(t => t.id));
        view.append(detail.added.filter(id => { const c = s.cards.get(id); return c && !c.seen && listed.has(c.topicId); }));
        counts();
      }
      if (kind === 'topics') { view.dropUnlisted(); counts(); }
    });
  },
  unmount() { view?.unmount(); view = null; },
});
