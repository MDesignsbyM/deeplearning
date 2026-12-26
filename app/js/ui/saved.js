// Saved: cards the owner kept, newest first. A tap opens the deep dive.
import { registerScreen } from '../screens.js';
import { esc } from '../util.js';
import { svg } from './icons.js';
import { openSheet, closeSheet, refreshSheet } from './sheet.js';
import { reactions, metaFor } from './feed-scroll.js';
import { miniCardHTML } from './card.js';
import { setBalance } from '../art/motion.js';
import { navBar } from './nav.js';

const savedMs = c => { const t = Date.parse(c.savedAt ?? ''); return Number.isNaN(t) ? 0 : t; };

registerScreen('saved', {
  mount(root, ctx) {
    root.classList.add('ios', 'saved');
    root.setAttribute('aria-labelledby', 'savt');
    root.innerHTML = `<div class="nav"><button class="back">${svg('back')}Settings</button><span class="t" aria-hidden="true">Saved</span><span></span></div>
      <h1 id="savt">Saved</h1>
      <p class="lead">Cards you kept. They stay until you remove them.</p>
      <ul class="group sq slist"></ul>
      <div class="empty">${svg('save')}<p>Tap the bookmark on any card to keep it here.</p></div>`;
    const list = root.querySelector('.slist'), empty = root.querySelector('.empty');
    const act = reactions(ctx);
    const getCard = id => ctx.store.state().cards.get(id);

    let shownKey = null;
    function draw() {
      const cards = [...ctx.store.state().cards.values()].filter(c => c.saved).sort((a, b) => savedMs(b) - savedMs(a));
      const metas = new Map(cards.map(c => [c.id, metaFor(ctx, c)]));
      // Each row is a full card drawing: rebuild only when what the rows show changes, not on every card change.
      const key = JSON.stringify(cards.map(c => { const m = metas.get(c.id); return [c.id, c.title, c.big, c.drawing, m.name, m.color, m.ink, m.fam]; }));
      if (key === shownKey) return;
      shownKey = key;
      list.innerHTML = cards.map(c => {
        const m = metas.get(c.id);
        return `<li><button data-id="${esc(c.id)}">${miniCardHTML(c, m, 'thumb')}<span class="sm"><span class="sn">${esc(c.title)}</span><span class="ss">${esc(m.name)}</span></span>${svg('chev')}</button></li>`;
      }).join('');
      list.querySelectorAll('.c[data-d=balance]').forEach(el => setBalance(el, -6));
      list.hidden = !cards.length;
      empty.hidden = !!cards.length;
    }

    root.querySelector('.back').addEventListener('click', () => ctx.show('settings'));
    navBar(root);
    list.addEventListener('click', e => {
      const b = e.target.closest('button[data-id]');
      if (!b) return;
      const id = b.dataset.id, card = getCard(id);
      if (!card) return;
      openSheet(card, metaFor(ctx, card), ctx.store.getDeep(id), {
        getCard: () => getCard(id),
        like: () => act.like(id), unlike: () => act.unlike(id),
        save: () => act.save(id), unsave: () => act.unsave(id),
        less: () => act.less(id),
      });
    });
    draw();
    ctx.listen((kind, detail) => {
      if (kind !== 'cards') return;
      draw();
      [...(detail?.changed || [])].forEach(refreshSheet);
    });
  },
  unmount() { closeSheet(); },
});
