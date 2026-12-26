// The ranked topic list in Settings: drag handles (with Sortable), move to top,
// and an Edit mode for removing topics. Each row shows its rank and one mark per card of its share of the pile.
import { esc } from '../util.js';
import { svg } from './icons.js';
import { topicMeta } from '../catalog.js';
import { shares, planRun, RECENT_WINDOW_MS } from '../logic/allocation.js';
import { withDefaults } from '../logic/settings.js';

const byRank = topics => [...topics].sort((a, b) => a.rank - b.rank);
const quiet = p => Promise.resolve(p).catch(() => {});
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function numbers(state, now) {
  const listed = byRank(state.topics), settings = withDefaults(state.settings);
  const cards = [...state.cards.values()];
  const target = shares(listed, settings.pileTarget);
  const ready = {}, add = {};
  for (const c of cards) if (!c.seen) ready[c.topicId] = (ready[c.topicId] || 0) + 1;
  const plan = planRun({
    now, settings, topics: listed,
    unreadCards: cards.filter(c => !c.seen),
    recentCards: cards.filter(c => now - Date.parse(c.createdAt) < RECENT_WINDOW_MS),
    openRequests: state.openRequests,
  });
  if (plan.action === 'research') for (const b of plan.batches) add[b.topicId] = (add[b.topicId] || 0) + b.count;
  return { listed, target, ready, add };
}

// One mark per card of the goal: 'r' ready, 'n' coming tonight, 'w' waiting.
export function markStates(ready, add, goal) {
  const r = Math.min(ready, goal), n = Math.min(add, goal - r);
  return Array.from({ length: goal }, (_, k) => (k < r ? 'r' : k < r + n ? 'n' : 'w'));
}

function rowHTML(t, i, { target, ready, add }) {
  const m = topicMeta(t), goal = target[t.id] || 1, r = Math.min(ready[t.id] || 0, goal), g = add[t.id] || 0;
  const label = goal - r <= 0 ? 'Full' : g > 0 ? `+${g} tonight` : 'Waits';
  const sub = r ? `${r} of ${goal} ready` : `New \u00b7 aims for ${goal}`;
  const c = esc(m.color);
  return `<li data-id="${esc(t.id)}">
    <span class="handle" aria-hidden="true">${svg('grip')}</span>
    <span class="rk sq" style="--c:${c};--t:${esc(m.ink)}">${i + 1}</span>
    <div class="tm"><div class="tn">${esc(m.name)}</div>
      <div class="segs" style="--c:${c}" aria-hidden="true">${markStates(ready[t.id] || 0, g, goal).map(k => `<i class="${k}"></i>`).join('')}</div>
      <div class="ts"><span>${sub}</span><span class="tg${g > 0 ? ' on' : ''}">${label}</span></div></div>
    <button class="totop" data-top aria-label="Move ${esc(m.name)} to the top"${i === 0 ? ' disabled' : ''}>${svg('top')}</button>
    <button class="rm" data-rm aria-label="Remove ${esc(m.name)}">${svg('minus')}</button>
  </li>`;
}

export function mountTopics(root, ctx, { header } = {}) {
  const { store } = ctx;
  root.innerHTML = `<ul class="group sq tlist"></ul>
    <p class="legend">Each mark is one card.<span><i></i>Ready</span><span><i class="o"></i>Coming tonight</span></p>
    <p class="note tempty" hidden>No topics yet. Add some below.</p>`;
  const list = root.querySelector('.tlist'), empty = root.querySelector('.tempty'), legend = root.querySelector('.legend');
  let editing = false, dragging = false, dirty = false, sortable = null;
  const editBtn = header ? (header.innerHTML = '<button class="link tedit">Edit</button>', header.querySelector('.tedit')) : null;

  function draw() {
    if (dragging) { dirty = true; return; }
    const n = numbers(store.state(), ctx.now());
    list.innerHTML = n.listed.map((t, i) => rowHTML(t, i, n)).join('');
    // All marks share one width: the biggest goal fills the row, so each row's length shows its share.
    list.style.setProperty('--nmax', Math.max(1, ...n.listed.map(t => n.target[t.id] || 1)));
    list.hidden = legend.hidden = !n.listed.length;
    empty.hidden = !!n.listed.length;
    if (editBtn) editBtn.hidden = !n.listed.length;
  }

  const nameOf = id => topicMeta(store.state().topics.find(t => t.id === id) || { id }).name;
  const order = () => [...list.children].map(li => li.dataset.id);
  // Ranks follow the rows at once, before the snapshot redraws them.
  const renumber = () => [...list.children].forEach((li, i) => {
    li.querySelector('.rk').textContent = i + 1;
    li.querySelector('[data-top]').disabled = i === 0;
  });

  editBtn?.addEventListener('click', () => {
    editing = !editing;
    list.classList.toggle('editing', editing);
    editBtn.textContent = editing ? 'Done' : 'Edit';
  });

  list.addEventListener('click', e => {
    const b = e.target.closest('button'), li = e.target.closest('li[data-id]');
    if (!b || !li) return;
    const id = li.dataset.id;
    if (b.hasAttribute('data-top')) {
      list.prepend(li);
      renumber();
      quiet(store.saveTopicOrder(order()));
      ctx.toast(`${nameOf(id)} is now first`);
    }
    if (b.hasAttribute('data-rm')) {
      if (list.children.length < 2) { ctx.toast('Keep at least one topic'); return; }
      const name = nameOf(id);
      li.remove();
      renumber();
      quiet(store.removeTopic(id));
      ctx.toast(`${name} removed`);
    }
  });

  if (window.Sortable) {
    list.classList.add('sortable');
    sortable = window.Sortable.create(list, {
      handle: '.handle', animation: reduceMotion() ? 0 : 150, forceFallback: true,
      onStart() { dragging = true; },
      onEnd() {
        dragging = false;
        renumber();
        quiet(store.saveTopicOrder(order()));
        if (dirty) { dirty = false; draw(); }
      },
    });
  }

  draw();
  return { update: draw, unmount() { sortable?.destroy(); } };
}
