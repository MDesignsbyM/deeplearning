// Swipe mode: a stack of three cards. Right is More, left is Less, a tap opens the deep dive.
// Back steps to the previous card: one swiped here, or one read in the last 48 hours.
import { swipeCardHTML } from './card.js';
import { fitBig } from './fit.js';
import { openSheet, closeSheet, refreshSheet, sheetOpenFor } from './sheet.js';
import { reactions, metaFor } from './feed-scroll.js';
import { svg } from './icons.js';
import { esc, safeUrl } from '../util.js';
import { buildFeed } from '../logic/feed.js';
import { shownPatch } from '../logic/actions.js';
import { setBalance } from '../art/motion.js';
import { createArtLoop } from '../art/loop.js';

const THRESHOLD_PX = 90, TAP_PX = 6, FLY_MS = 260;
const reduceQuery = matchMedia('(prefers-reduced-motion: reduce)');
const reduceMotion = () => reduceQuery.matches;
const quiet = p => Promise.resolve(p).catch(() => {});

export function mountSwipe(root, ctx) {
  const box = document.createElement('div');
  box.className = 'swipe';
  box.innerHTML = `<div class="stack"></div>
    <div class="sbtns">
      <button data-sb="back"><span class="ic glass">${svg('back')}</span>Back</button>
      <button data-sb="less"><span class="ic glass">${svg('less')}</span>Less</button>
      <button data-sb="save" aria-pressed="false"><span class="ic glass">${svg('save')}</span>Save</button>
      <button data-sb="like"><span class="ic glass">${svg('heart')}</span>More</button>
    </div>`;
  root.append(box);
  const stack = box.querySelector('.stack'), btns = box.querySelector('.sbtns'), saveBtn = btns.querySelector('[data-sb=save]'), backBtn = btns.querySelector('[data-sb=back]');
  const deciders = [...btns.querySelectorAll('[data-sb=less],[data-sb=save],[data-sb=like]')];

  const bodies = new Map(), shown = new Set();
  const getCard = id => bodies.get(id) ?? ctx.store.state().cards.get(id);
  const act = reactions(ctx, { getCard, onLocal: (id, body) => { bodies.set(id, body); sync(id); } });
  let queue = [], at = 0, flying = false, alive = true;

  // One motion loop for the top card (design 7.4); it stops behind the deep dive, in the background and under Reduce Motion.
  const loop = createArtLoop({
    current: () => stack.querySelector('.sc.s0.live'),
    active: () => alive && !reduceMotion() && !sheetOpenFor() && document.visibilityState === 'visible',
  });
  const onVisible = () => loop.kick();
  document.addEventListener('visibilitychange', onVisible);
  reduceQuery.addEventListener('change', onVisible);

  const topId = () => queue[at]?.id ?? null;

  function sync(id) {
    if (id === topId()) saveBtn.setAttribute('aria-pressed', String(!!getCard(id)?.saved));
    refreshSheet(id);
  }

  function markShown(id) {
    if (!id || shown.has(id)) return;
    shown.add(id);
    const card = getCard(id); if (!card || queue[at].kind === 'read') return;
    const patch = shownPatch(card, queue[at].kind, ctx.now());
    bodies.set(id, { ...card, ...patch });
    quiet(ctx.store.updateCard(id, patch));
    root.dispatchEvent(new CustomEvent('feed:counts'));
  }

  function render() {
    const visible = queue.slice(at, at + 3);
    backBtn.disabled = at === 0;
    deciders.forEach(b => { b.hidden = !visible.length; });
    if (!visible.length) {
      const s = ctx.store.state(), url = safeUrl(s.settings.taskUrl);
      const title = s.cards.size ? "You're all caught up" : 'Your first cards arrive tonight.';
      stack.innerHTML = `<div class="sempty">${svg('moon')}<h2>${title}</h2><p>New cards arrive tonight.</p>${url ? `<a class="primary" href="${esc(url)}" target="_blank" rel="noopener">Research now</a>` : ''}</div>`;
      btns.hidden = at === 0;
      return;
    }
    btns.hidden = false;
    stack.innerHTML = visible.map(({ id, kind }, depth) => swipeCardHTML({ ...getCard(id), id }, metaFor(ctx, getCard(id)), kind, depth)).reverse().join('');
    stack.querySelectorAll('.sc[data-d=balance]').forEach(el => setBalance(el, -6));
    stack.querySelectorAll('.sc .body .big').forEach(fitBig);
    const topEl = stack.querySelector('.sc.s0');
    topEl.classList.add('live');
    loop.kick();
    drag(topEl);
    sync(topEl.dataset.id);
    markShown(topEl.dataset.id);
  }

  function advance() { at++; flying = false; render(); root.dispatchEvent(new CustomEvent('feed:counts')); }

  function decide(id, dir) {
    const card = getCard(id); if (!card) return;
    if (dir > 0 && card.reaction !== 'like') act.like(id);
    if (dir < 0 && card.reaction !== 'less') act.less(id);
  }

  function fly(el, dir) {
    if (flying) return;
    flying = true;
    const id = el.dataset.id;
    el.style.setProperty(dir > 0 ? '--yes' : '--no', 1);
    el.style.transform = `translate(${dir * 130}%,0) rotate(${dir * 22}deg)`;
    decide(id, dir);
    if (reduceMotion()) advance(); else setTimeout(advance, FLY_MS);
  }

  function open(id) {
    const card = getCard(id); if (!card) return;
    openSheet({ ...card, id }, metaFor(ctx, card), ctx.store.getDeep(id), {
      getCard: () => getCard(id),
      like: () => act.like(id), unlike: () => act.unlike(id),
      save: () => act.save(id), unsave: () => act.unsave(id),
      less: () => { act.less(id); if (topId() === id) { flying = true; advance(); } },
      onClose: () => loop.kick(),
    });
  }

  function drag(el) {
    let x0 = 0, y0 = 0, dx = 0, dy = 0, on = false;
    el.addEventListener('pointerdown', e => {
      if (flying) return;
      on = true; x0 = e.clientX; y0 = e.clientY; dx = dy = 0;
      el.setPointerCapture(e.pointerId); el.classList.add('drag');
    });
    el.addEventListener('pointermove', e => {
      if (!on) return;
      dx = e.clientX - x0; dy = e.clientY - y0;
      el.style.transform = `translate(${dx}px,${dy * 0.25}px) rotate(${dx / 18}deg)`;
      el.style.setProperty('--yes', Math.max(0, Math.min(1, dx / THRESHOLD_PX)));
      el.style.setProperty('--no', Math.max(0, Math.min(1, -dx / THRESHOLD_PX)));
    });
    const end = () => {
      if (!on) return;
      on = false; el.classList.remove('drag');
      if (Math.abs(dx) < TAP_PX && Math.abs(dy) < TAP_PX) { el.style.transform = ''; open(el.dataset.id); return; }
      if (Math.abs(dx) > THRESHOLD_PX) { fly(el, dx > 0 ? 1 : -1); return; }
      el.style.transform = ''; el.style.setProperty('--yes', 0); el.style.setProperty('--no', 0);
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }

  btns.addEventListener('click', e => {
    const b = e.target.closest('button[data-sb]');
    const el = stack.querySelector('.sc.s0');
    if (b?.dataset.sb === 'back') { if (at > 0 && !flying) { at--; render(); root.dispatchEvent(new CustomEvent('feed:counts')); } return; }
    if (!b || !el || flying) return;
    const id = el.dataset.id;
    if (b.dataset.sb === 'save') { getCard(id)?.saved ? act.unsave(id) : act.save(id); return; }
    fly(el, b.dataset.sb === 'like' ? 1 : -1);
  });

  // Build once.
  const s = ctx.store.state();
  queue = buildFeed({ now: ctx.now(), topics: s.topics, cards: [...s.cards.values()] });
  for (const { id } of queue) bodies.set(id, s.cards.get(id));
  at = queue.findIndex(q => q.kind !== 'read');
  if (at < 0) at = queue.length;
  // The top card counts as read the moment it shows: one left on top without a swipe comes back on top.
  if (at > 0 && !getCard(queue[at - 1].id)?.reaction) at--;
  render();

  return {
    patch(id) {
      const card = ctx.store.state().cards.get(id);
      if (!card || !queue.some(q => q.id === id)) return;
      bodies.set(id, card);
      sync(id);
    },
    append(ids) {
      const s = ctx.store.state();
      const add = ids.filter(id => s.cards.get(id) && !queue.some(q => q.id === id))
        .sort((a, b) => String(s.cards.get(a).createdAt).localeCompare(String(s.cards.get(b).createdAt)));
      if (!add.length) return;
      const wasEmpty = at >= queue.length;
      for (const id of add) { bodies.set(id, s.cards.get(id)); queue.push({ id, kind: 'fresh' }); }
      if (wasEmpty || queue.length - at <= 3) render();
    },
    dropUnlisted() {
      const listed = new Set(ctx.store.state().topics.map(t => t.id));
      const keep = (q, i) => i < at || q.kind === 'review' || listed.has(getCard(q.id)?.topicId);
      if (queue.every(keep)) return;
      queue = queue.filter(keep);
      render();
    },
    has: id => queue.some(q => q.id === id),
    unread: () => queue.slice(at).filter(q => q.kind === 'fresh' && !getCard(q.id)?.seen).length,
    unmount() {
      alive = false; loop.stop();
      document.removeEventListener('visibilitychange', onVisible); reduceQuery.removeEventListener('change', onVisible);
      closeSheet();
    },
  };
}
