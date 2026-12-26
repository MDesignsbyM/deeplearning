// Settings: Saved, topics (mount point for Task 13), research controls, feed style.
import { registerScreen } from '../screens.js';
import { esc, safeUrl, iso } from '../util.js';
import { svg } from './icons.js';
import { topicMeta } from '../catalog.js';
import { formatRun } from '../logic/runs.js';
import { planRun, RECENT_WINDOW_MS } from '../logic/allocation.js';
import { isPaused, pauseFor24h, remainingMs, formatRemaining } from '../logic/settings.js';
import { lessPrompt } from '../logic/feed.js';
import { mountTopics } from './topics.js';
import { miniCardHTML } from './card.js';
import { setBalance } from '../art/motion.js';
import { navBar } from './nav.js';

const COUNTDOWN_MS = 30e3, PEEK = 3;
const savedMs = c => { const t = Date.parse(c.savedAt ?? ''); return Number.isNaN(t) ? 0 : t; };
const quiet = p => Promise.resolve(p).catch(() => {});
const byRank = topics => [...topics].sort((a, b) => a.rank - b.rank);

// Lesses since the topic last asked count toward the prompt.
function promptTopics(topics, now) {
  const fresh = topics.map(t => {
    const asked = Date.parse(t.lessAskedAt ?? '');
    return Number.isNaN(asked) ? t : { ...t, lessAt: (t.lessAt || []).filter(s => Date.parse(s) > asked) };
  });
  const last = byRank(topics).at(-1)?.id;
  return lessPrompt(fresh, now).filter(id => id !== last);
}

let off = null;

registerScreen('settings', {
  mount(root, ctx) {
    const { store } = ctx;
    root.classList.add('ios');
    root.setAttribute('aria-labelledby', 'sett');
    root.innerHTML = `<div class="nav"><button class="back" data-go="feed">${svg('back')}Cards</button><span class="t" aria-hidden="true">Settings</span><span></span></div>
      <h1 id="sett">Settings</h1>
      <div class="lessbox"></div>
      <h2 class="sec">Saved</h2>
      <ul class="group sq"><li class="rowli"><button class="row" data-go="saved">Saved cards<span class="peek" aria-hidden="true"></span><span class="val scount">0</span>${svg('chev')}</button></li></ul>
      <div class="sech"><h2 class="sec">Your topics</h2><span class="sechx"></span></div>
      <div id="topics-slot"></div>
      <ul class="group sq gap"><li class="rowli"><button class="row addrow" data-go="browse">${svg('plus')}Add topics</button></li></ul>
      <h2 class="sec">Research</h2>
      <div class="night"></div>
      <ul class="group sq gap"><li class="rowli"><div class="row swrow"><span class="swtext"><span>Pause research for 24 hours</span><span class="ts pausets"></span></span><button class="switch" role="switch" aria-checked="false" aria-label="Pause research for 24 hours"></button></div></li></ul>
      <div class="links"></div>
      <h2 class="sec">Feed style</h2>
      <div class="iseg" role="group" aria-label="Feed style"><button data-mode="scroll" aria-pressed="false">Scroll</button><button data-mode="swipe" aria-pressed="false">Swipe</button></div>`;

    const $ = s => root.querySelector(s);
    let pendingPause; // optimistic pausedUntil until the snapshot catches up
    const settings = () => ({ ...store.state().settings, ...(pendingPause !== undefined ? { pausedUntil: pendingPause } : {}) });

    function drawSaved() {
      const saved = [...store.state().cards.values()].filter(c => c.saved).sort((a, b) => savedMs(b) - savedMs(a));
      $('.scount').textContent = saved.length;
      const peek = $('.peek');
      peek.innerHTML = saved.slice(0, PEEK).map(c => miniCardHTML(c, topicMeta(store.state().topics.find(t => t.id === c.topicId) || { id: c.topicId }), 'mini')).join('');
      peek.querySelectorAll('.c[data-d=balance]').forEach(el => setBalance(el, -6));
    }

    function drawLess() {
      const s = store.state(), ids = promptTopics(s.topics, ctx.now());
      $('.lessbox').innerHTML = ids.slice(0, 1).map(id => {
        const t = s.topics.find(x => x.id === id), name = topicMeta(t).name;
        return `<div class="banner" data-topic="${esc(id)}"><p><strong>Move ${esc(name)} down?</strong> You marked Less on it 3 times this week.</p>
          <div class="bbtns"><button class="primary" data-less="down">Move down</button><button class="secondary" data-less="keep">Keep it here</button></div></div>`;
      }).join('');
    }

    function drawResearch() {
      const s = store.state(), set = settings(), now = ctx.now();
      const paused = isPaused(set, now);
      const sw = $('.switch');
      sw.setAttribute('aria-checked', String(paused));
      $('.pausets').textContent = paused ? `Paused for ${formatRemaining(remainingMs(set, now))}` : 'Use it on nights you work late';
      const cards = [...s.cards.values()];
      const plan = planRun({
        now, settings: set, topics: s.topics,
        unreadCards: cards.filter(c => !c.seen),
        recentCards: cards.filter(c => now - Date.parse(c.createdAt) < RECENT_WINDOW_MS),
        openRequests: s.openRequests,
      });
      let body;
      if (plan.action === 'research') {
        const add = {};
        for (const b of plan.batches) add[b.topicId] = (add[b.topicId] || 0) + b.count;
        const used = byRank(s.topics).filter(t => add[t.id] > 0);
        body = `<p>Tonight: up to ${plan.total} new card${plan.total === 1 ? '' : 's'}, the biggest share for your top topics.</p>
          <div class="nbar">${used.map(t => `<i style="width:${(add[t.id] / plan.total) * 100}%;--c:${esc(topicMeta(t).color)}"></i>`).join('')}</div>
          <div class="nleg">${used.map(t => `<span><span class="mdot" style="--c:${esc(topicMeta(t).color)}"></span>${esc(topicMeta(t).name)} +${add[t.id]}</span>`).join('')}</div>`;
      } else {
        body = `<p>${{
          'paused': 'Research is paused.',
          'no-topics': 'Add a topic and research starts tonight.',
          'pile-full': 'Your pile is full, so nothing is planned tonight.',
          'cap-reached': "Tonight's limit is already used up.",
        }[plan.reason] || 'Nothing is planned tonight.'}</p>`;
      }
      $('.night').innerHTML = `<div class="nh"><span class="moon">${svg('moon')}</span><div><strong>${esc(formatRun(s.runs[0], now))}</strong><span>${paused ? 'Starts again by itself when the pause ends' : 'Next run tonight, while you sleep'}</span></div></div>${body}`;
      const url = safeUrl(set.taskUrl);
      $('.links').innerHTML = url
        ? `<ul class="group sq gap"><li class="rowli"><a class="row" href="${esc(url)}" target="_blank" rel="noopener">Research now${svg('chev')}</a></li>
           <li class="rowli"><a class="row" href="${esc(url)}" target="_blank" rel="noopener">Turn research off or on${svg('chev')}</a></li></ul>
           <p class="note">Both open the research task in Claude. Tap Run now there for cards within the hour.</p>`
        : `<p class="note">Research link isn't set up yet.</p>`;
    }

    function drawMode() {
      const mode = settings().feedMode === 'swipe' ? 'swipe' : 'scroll';
      root.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
    }

    const slot = mountTopics($('#topics-slot'), ctx, { header: $('.sechx') });
    navBar(root);

    root.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.go === 'browse') return ctx.show('browse', { mode: 'add' });
      if (b.dataset.go) return ctx.show(b.dataset.go);
      if (b.dataset.mode) {
        if (settings().feedMode === b.dataset.mode) return;
        quiet(store.saveSettings({ feedMode: b.dataset.mode }));
        root.querySelectorAll('[data-mode]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
        return;
      }
      if (b.classList.contains('switch')) {
        const next = isPaused(settings(), ctx.now()) ? null : pauseFor24h(ctx.now());
        pendingPause = next;
        quiet(store.saveSettings({ pausedUntil: next }).finally(() => { pendingPause = undefined; drawResearch(); }));
        ctx.toast(next ? 'Research paused for 24 hours' : 'Research is back on');
        drawResearch();
        return;
      }
      if (b.dataset.less) {
        const id = b.closest('[data-topic]').dataset.topic, now = ctx.now();
        if (b.dataset.less === 'down') {
          const ids = byRank(store.state().topics).map(t => t.id), i = ids.indexOf(id);
          if (i >= 0 && i < ids.length - 1) [ids[i], ids[i + 1]] = [ids[i + 1], ids[i]];
          quiet(store.saveTopicOrder(ids));
          ctx.toast('Moved down one place');
        }
        quiet(store.updateTopic(id, { lessAskedAt: iso(now) }));
        b.closest('[data-topic]').remove();
      }
    });

    drawSaved(); drawLess(); drawResearch(); drawMode();
    const timer = setInterval(drawResearch, COUNTDOWN_MS);
    ctx.listen(kind => {
      if (kind === 'cards') { drawSaved(); drawResearch(); }
      if (kind === 'topics') { slot.update?.(); drawLess(); drawResearch(); }
      if (kind === 'settings') { drawResearch(); drawMode(); }
      if (kind === 'runs' || kind === 'requests') drawResearch();
    });
    off = () => { clearInterval(timer); slot.unmount?.(); };
  },
  unmount() { off?.(); off = null; },
});
