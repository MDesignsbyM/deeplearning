// Scroll mode: one full-screen card per snap point, built once per mount.
// Cards read in the last 48 hours sit above the first unread card, where the feed opens.
// Snapshots patch cards in place and append new ones; the feed never rebuilds.
import { cardHTML, endCardHTML, endArtSVG, pressed, syncCardArt } from './card.js';
import { fitBig } from './fit.js';
import { openSheet, closeSheet, refreshSheet, sheetOpenFor } from './sheet.js';
import { svg } from './icons.js';
import { topicMeta } from '../catalog.js';
import { buildFeed } from '../logic/feed.js';
import { artWindow } from '../logic/art-window.js';
import { resolveArt, artSVG } from '../art/render.js';
import { setBalance } from '../art/motion.js';
import { createArtLoop } from '../art/loop.js';
import { f1 } from '../art/core.js';
import { likePatch, unlikePatch, savePatch, unsavePatch, lessPatch, shownPatch, topicReactionPatch } from '../logic/actions.js';

const SEEN_MS = 1500, SEEN_RATIO = 0.6, LIVE_RATIO = 0.6, TAP_MS = 250, BURST_MS = 750;
// Parallax while scrolling: the big word and the drawing move by these shares of the card's offset.
const BIG_SHIFT = .3, WORLD_SHIFT = .12, PARALLAX_REACH = 1.2;
// A busy drawing (digits, halftone) can take a whole frame on a slow phone: while the feed scrolls,
// drawings off screen wait until no scroll event has come for this long.
const SETTLE_MS = 120;
const reduceQuery = matchMedia('(prefers-reduced-motion: reduce)');
const reduceMotion = () => reduceQuery.matches;
const quiet = p => Promise.resolve(p).catch(() => {});

export const metaFor = (ctx, card) => topicMeta(ctx.store.state().topics.find(t => t.id === card.topicId) || { id: card.topicId });

// Reactions shared by scroll and swipe modes. onLocal(id, body) sees the optimistic body.
export function reactions(ctx, { getCard = id => ctx.store.state().cards.get(id), onLocal = () => {} } = {}) {
  const { store } = ctx;
  const topicOf = card => store.state().topics.find(t => t.id === card.topicId);
  const apply = (id, patch) => {
    const card = getCard(id);
    onLocal(id, { ...card, ...patch });
    return quiet(store.updateCard(id, patch));
  };
  const react = (card, kind) => { const t = topicOf(card); if (t) quiet(store.updateTopic(t.id, topicReactionPatch(t, kind, ctx.now()))); };
  return {
    like(id) {
      const card = getCard(id); if (!card) return;
      apply(id, likePatch(card, ctx.now()));
      react(card, 'like');
      quiet(store.addRequest({ cardId: id, topicId: card.topicId }));
      ctx.toast(`More on ${metaFor(ctx, card).name} tonight`);
    },
    unlike(id) {
      const card = getCard(id); if (!card) return;
      apply(id, unlikePatch(card));
      quiet(store.cancelRequest(id));
      ctx.toast('Removed from tonight');
    },
    save(id) { const card = getCard(id); if (!card) return; apply(id, savePatch(card, ctx.now())); ctx.toast('Saved'); },
    unsave(id) { const card = getCard(id); if (!card) return; apply(id, unsavePatch(card)); ctx.toast('Removed from saved'); },
    less(id) {
      const card = getCard(id); if (!card) return;
      if (card.reaction === 'like') quiet(store.cancelRequest(id));
      apply(id, lessPatch(card, ctx.now()));
      react(card, 'less');
      ctx.toast('Less like this, noted');
    },
    unless(id) { const card = getCard(id); if (!card) return; apply(id, { reaction: null, reactedAt: null }); ctx.toast('Undone'); },
  };
}

export function mountScroll(root, ctx) {
  const snap = document.createElement('div');
  snap.className = 'snap';
  snap.tabIndex = 0;
  snap.setAttribute('aria-label', 'Learning cards');
  root.append(snap);

  const els = new Map(), kinds = new Map(), bodies = new Map(), shown = new Set(), timers = new Map();
  const getCard = id => bodies.get(id) ?? ctx.store.state().cards.get(id);
  const act = reactions(ctx, { getCard, onLocal: (id, body) => { bodies.set(id, body); sync(id); } });
  let tap = null, endEl = null, artRaf = 0, alive = true, kickLoop = () => {};

  // Art near the screen only (design 7.4): the card on screen and two each side; cleared beyond four.
  // Motion functions keep handles to drawing parts on the card (el._ds, el._p...): forget them when the drawing changes.
  const forgetMotion = el => { for (const k of Object.keys(el)) if (k.startsWith('_')) delete el[k]; };
  // The text block's height feeds the short-screen lift (app.css). Watched only on cards with art;
  // it fires once when watched, then only if the text changes size (fonts, rotation).
  // The big word is fitted to its width in the next frame: resizing it inside this callback would make the
  // observer report a loop error. A word shrunk on a narrow screen starts again from full size on a wider one.
  const toFit = new Set();
  let fitRaf = 0;
  const fitSoon = big => {
    if (!big) return;
    toFit.add(big);
    fitRaf ||= requestAnimationFrame(() => {
      fitRaf = 0;
      for (const b of toFit) {
        if (!b.isConnected) continue;
        const w = b.clientWidth;
        if (b.style.fontSize && Number(b.dataset.fitw) < w) b.style.removeProperty('font-size');
        fitBig(b);
        b.dataset.fitw = String(w);
      }
      toFit.clear();
    });
  };
  const textSize = new ResizeObserver(entries => {
    for (const e of entries) {
      fitSoon(e.target.querySelector('.big'));
      e.target.parentElement?.style.setProperty('--bh', `${f1(e.borderBoxSize?.[0]?.blockSize ?? e.target.offsetHeight)}px`);
    }
  });
  function drawArt(el) {
    const id = el.dataset.id, card = id && getCard(id), world = el.querySelector('.world');
    if (!world || (!card && !el.classList.contains('end'))) return;
    forgetMotion(el);
    const text = el.querySelector(':scope>.body');
    if (text) textSize.observe(text);
    if (card) {
      const art = resolveArt({ ...card, id }, metaFor(ctx, card));
      syncCardArt(el, art);
      world.innerHTML = artSVG(art);
    } else world.innerHTML = endArtSVG();
    el.dataset.art = '';
    if (el.dataset.d === 'balance') setBalance(el, -6);
    kickLoop(); // the loop stops on still drawings, so a redraw restarts it
  }
  function clearArt(el) {
    forgetMotion(el); el.querySelector('.world')?.replaceChildren(); delete el.dataset.art;
    const text = el.querySelector(':scope>.body');
    if (text) textSize.unobserve(text);
  }
  // Off-screen drawings wait in a queue: drawn one per frame, nearest card first.
  let queue = [], queueRaf = 0, settleTimer = 0, lastTop = 0;
  function drawQueued() {
    queueRaf = 0;
    const el = queue.shift();
    if (el?.isConnected && !('art' in el.dataset)) drawArt(el);
    if (queue.length) queueRaf = requestAnimationFrame(drawQueued);
  }
  // now: draw the whole window at once (opening, cards added or removed). Otherwise (scrolling) the card on
  // screen and the next one in the scroll direction draw at once, so a fast flick never meets a blank card;
  // the rest wait for the scroll to settle.
  function paintArt({ now = true } = {}) {
    const kids = [...snap.children];
    const top = snap.scrollTop, dir = Math.sign(top - lastTop);
    lastTop = top;
    const current = Math.round(top / (snap.clientHeight || 1));
    const drawn = new Set(kids.flatMap((el, i) => ('art' in el.dataset ? [i] : [])));
    const { add, remove } = artWindow(current, kids.length, drawn);
    remove.forEach(i => clearArt(kids[i]));
    cancelAnimationFrame(queueRaf); queueRaf = 0; clearTimeout(settleTimer);
    if (now) { add.forEach(i => drawArt(kids[i])); queue = []; return; }
    const first = [current, dir ? current + dir : -1].filter(i => add.includes(i));
    first.forEach(i => drawArt(kids[i]));
    const later = add.filter(i => !first.includes(i)).sort((a, b) => Math.abs(a - current) - Math.abs(b - current));
    queue = later.map(i => kids[i]);
    if (queue.length) settleTimer = setTimeout(() => { queueRaf = requestAnimationFrame(drawQueued); }, SETTLE_MS);
  }
  // Parallax (design 7.4): cards near the screen shift their big word and drawing as they scroll. None under Reduce Motion.
  // All positions are read before any style is written, so the frame lays out once.
  function parallax() {
    if (reduceMotion()) return;
    const H = snap.clientHeight || 1, top = snap.scrollTop;
    const near = [...snap.children].map(el => [el, (el.offsetTop - top) / H]).filter(([, p]) => Math.abs(p) <= PARALLAX_REACH);
    for (const [el, p] of near) {
      const big = el.querySelector('.body .big'), world = el.querySelector('.world');
      if (big) big.style.transform = `translate3d(0,${f1(p * H * BIG_SHIFT)}px,0)`;
      if (world) world.style.transform = `translate3d(0,${f1(p * H * WORLD_SHIFT)}px,0)`;
    }
  }
  function stillParallax() { for (const el of snap.querySelectorAll('.body .big, .world')) el.style.removeProperty('transform'); }
  snap.addEventListener('scroll', () => { artRaf ||= requestAnimationFrame(() => { artRaf = 0; parallax(); paintArt({ now: false }); }); }, { passive: true });
  // A rotation changes the card height that parallax offsets are measured in, without a scroll event.
  const onResize = () => { artRaf ||= requestAnimationFrame(() => { artRaf = 0; parallax(); paintArt(); }); };
  addEventListener('resize', onResize);

  // One motion loop for the live card (the one at least 60% on screen). It stops behind the deep dive,
  // in the background and under Reduce Motion.
  const loop = createArtLoop({
    current: () => snap.querySelector('.c.live[data-art]'), // a card whose drawing still waits has nothing to move
    active: () => alive && !reduceMotion() && !sheetOpenFor() && document.visibilityState === 'visible',
  });
  kickLoop = () => loop.kick();
  const live = new IntersectionObserver(entries => {
    for (const e of entries) e.target.classList.toggle('live', e.intersectionRatio >= LIVE_RATIO);
    loop.kick();
  }, { root: snap, threshold: LIVE_RATIO });
  const onVisible = () => loop.kick();
  const onReduce = () => { if (reduceMotion()) stillParallax(); else parallax(); loop.kick(); };
  document.addEventListener('visibilitychange', onVisible);
  reduceQuery.addEventListener('change', onReduce);

  const io = new IntersectionObserver(entries => {
    for (const e of entries) {
      const id = e.target.dataset.id;
      if (!id || shown.has(id)) continue;
      if (e.intersectionRatio >= SEEN_RATIO) { if (!timers.has(id)) timers.set(id, setTimeout(() => markShown(id), SEEN_MS)); }
      else { clearTimeout(timers.get(id)); timers.delete(id); }
    }
  }, { root: snap, threshold: SEEN_RATIO });

  function markShown(id) {
    timers.delete(id);
    if (shown.has(id)) return;
    shown.add(id);
    const card = getCard(id); if (!card || kinds.get(id) === 'read') return;
    const patch = shownPatch(card, kinds.get(id), ctx.now());
    bodies.set(id, { ...card, ...patch });
    quiet(ctx.store.updateCard(id, patch));
    root.dispatchEvent(new CustomEvent('feed:counts'));
  }

  function register(el) { els.set(el.dataset.id, el); io.observe(el); live.observe(el); }

  function renderEnd() {
    const s = ctx.store.state();
    const html = endCardHTML({ hasAnyCards: s.cards.size > 0 || els.size > 0, taskUrl: s.settings.taskUrl });
    if (endEl) { live.unobserve(endEl); endEl.outerHTML = html; } else snap.insertAdjacentHTML('beforeend', html);
    endEl = snap.querySelector('.c.end');
    live.observe(endEl);
  }

  function sync(id) {
    const el = els.get(id), card = getCard(id);
    if (el && card) for (const b of el.querySelectorAll('[data-act]')) b.setAttribute('aria-pressed', pressed(card, b.dataset.act));
    refreshSheet(id);
  }

  // Keep the card on screen where it is while cards are added or removed around it.
  function keepPosition(change) {
    const at = snap.children[Math.round(snap.scrollTop / (snap.clientHeight || 1))];
    change();
    if (at?.isConnected && snap.scrollTop !== at.offsetTop) snap.scrollTop = at.offsetTop;
  }

  function open(id) {
    const card = getCard(id); if (!card) return;
    openSheet({ ...card, id }, metaFor(ctx, card), ctx.store.getDeep(id), {
      getCard: () => getCard(id),
      like: () => act.like(id), unlike: () => act.unlike(id),
      save: () => act.save(id), unsave: () => act.unsave(id),
      less: () => { act.less(id); next(); },
      onClose: () => loop.kick(),
    });
  }

  function next() { snap.scrollBy({ top: snap.clientHeight, behavior: reduceMotion() ? 'auto' : 'smooth' }); }

  function doubleTap(el, id) {
    if (getCard(id)?.reaction !== 'like') act.like(id);
    if (reduceMotion()) return;
    const b = document.createElement('div');
    b.className = 'burst';
    b.innerHTML = svg('heart');
    el.append(b);
    setTimeout(() => b.remove(), BURST_MS);
  }

  function onAct(name, id) {
    const card = getCard(id); if (!card) return;
    if (name === 'like') card.reaction === 'like' ? act.unlike(id) : act.like(id);
    if (name === 'save') card.saved ? act.unsave(id) : act.save(id);
    if (name === 'less') { if (card.reaction === 'less') act.unless(id); else { act.less(id); next(); } }
  }

  snap.addEventListener('click', e => {
    const el = e.target.closest('.c[data-id]');
    const btn = e.target.closest('button');
    if (btn && el) {
      if (btn.dataset.act) onAct(btn.dataset.act, el.dataset.id);
      else if (btn.hasAttribute('data-open')) open(el.dataset.id);
      return;
    }
    if (!el || e.target.closest('a')) return;
    const id = el.dataset.id;
    if (tap?.id === id) { clearTimeout(tap.timer); tap = null; doubleTap(el, id); return; }
    clearTimeout(tap?.timer);
    tap = { id, timer: setTimeout(() => { tap = null; open(id); }, TAP_MS) };
  });

  // Build once.
  const s = ctx.store.state();
  const items = buildFeed({ now: ctx.now(), topics: s.topics, cards: [...s.cards.values()] });
  snap.innerHTML = items.map(({ id, kind }) => {
    const card = s.cards.get(id);
    bodies.set(id, card); kinds.set(id, kind);
    return cardHTML(card, metaFor(ctx, card), kind);
  }).join('');
  snap.querySelectorAll('.c[data-id]').forEach(register);
  renderEnd();
  // Open at the first card not read yet (the end card when all are read); read cards sit above.
  const jump = () => { const el = snap.querySelector('.c:not([data-kind=read])'); if (el && snap.scrollTop !== el.offsetTop) snap.scrollTop = el.offsetTop; };
  jump();
  paintArt();
  requestAnimationFrame(() => { jump(); paintArt(); parallax(); });

  return {
    patch(id) {
      const card = ctx.store.state().cards.get(id);
      if (!card || !els.has(id)) return;
      bodies.set(id, card);
      sync(id);
    },
    append(ids) {
      const s = ctx.store.state();
      const add = ids.filter(id => !els.has(id) && s.cards.get(id))
        .sort((a, b) => String(s.cards.get(a).createdAt).localeCompare(String(s.cards.get(b).createdAt)));
      if (!add.length) return;
      keepPosition(() => {
        for (const id of add) {
          const card = s.cards.get(id);
          bodies.set(id, card); kinds.set(id, 'fresh');
          endEl.insertAdjacentHTML('beforebegin', cardHTML(card, metaFor(ctx, card), 'fresh'));
          register(endEl.previousElementSibling);
        }
        renderEnd();
      });
      paintArt();
      parallax();
    },
    // Review Focus 5: unread and encore cards of a removed topic leave; review cards stay.
    dropUnlisted() {
      const listed = new Set(ctx.store.state().topics.map(t => t.id));
      const gone = [...els.keys()].filter(id => kinds.get(id) !== 'review' && !listed.has(getCard(id)?.topicId));
      if (!gone.length) return;
      keepPosition(() => gone.forEach(id => { io.unobserve(els.get(id)); live.unobserve(els.get(id)); els.get(id).remove(); els.delete(id); }));
      paintArt();
      parallax();
    },
    has: id => els.has(id),
    unread: () => [...els.keys()].filter(id => kinds.get(id) === 'fresh' && !getCard(id)?.seen).length,
    unmount() {
      alive = false; loop.stop(); io.disconnect(); live.disconnect(); textSize.disconnect(); cancelAnimationFrame(queueRaf); clearTimeout(settleTimer); timers.forEach(clearTimeout); clearTimeout(tap?.timer); cancelAnimationFrame(artRaf); cancelAnimationFrame(fitRaf);
      document.removeEventListener('visibilitychange', onVisible); reduceQuery.removeEventListener('change', onReduce); removeEventListener('resize', onResize);
      closeSheet();
    },
  };
}
