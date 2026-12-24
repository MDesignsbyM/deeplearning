// Temporary screens until the feed (Task 10) and onboarding (Task 13) exist.
import { registerScreen } from '../screens.js';
import { buildFeed } from '../logic/feed.js';

registerScreen('feed', {
  mount(root, ctx) {
    root.classList.add('feed');
    const draw = () => {
      const s = ctx.store.state();
      const first = buildFeed({ now: ctx.now(), topics: s.topics, cards: [...s.cards.values()] })[0];
      const h2 = document.createElement('h2');
      h2.textContent = first ? s.cards.get(first.id).title : 'Your first cards arrive tonight.';
      root.replaceChildren(h2);
    };
    draw();
    ctx.listen(kind => { if (kind === 'cards' || kind === 'topics') draw(); });
  },
  unmount() {},
});

registerScreen('browse', {
  mount(root) {
    root.classList.add('ios');
    root.innerHTML = '<h1>Pick your topics</h1>';
  },
  unmount() {},
});
