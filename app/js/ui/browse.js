// Browse: onboarding at first launch, "Add topics" afterwards.
// Search, a Popular group first, then the catalog by category; any subject can be added as your own.
import { registerScreen } from '../screens.js';
import { esc } from '../util.js';
import { svg } from './icons.js';
import { CATEGORIES, TOPICS, POPULAR_IDS, SAMPLE_TOPIC_IDS, slug, topicMeta } from '../catalog.js';

const NAME_MAX = 80;
const fold = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const byRank = topics => [...topics].sort((a, b) => a.rank - b.rank);
const quiet = p => Promise.resolve(p).catch(() => {});
const CATALOG = new Map(TOPICS.map(t => [t.id, t]));
const CAT_NAME = new Map(CATEGORIES.map(c => [c.id, c.name]));

// Names in any script get an id: the slug, or a short hash when the slug is empty (Hebrew, emoji).
export function customId(name) {
  const s = slug(name);
  if (s) return `custom-${s}`;
  let h = 5381;
  for (const ch of name) h = (h * 33 + ch.codePointAt(0)) >>> 0;
  return `custom-${h.toString(36)}`;
}

const entry = t => ({ id: t.id, name: t.name, category: t.category ?? t.cat ?? null, custom: !!t.custom });

let off = null;

registerScreen('browse', {
  mount(root, ctx) {
    const { store } = ctx;
    const onb = ctx.opts.mode === 'onboarding';
    root.classList.add('ios', 'browse');
    if (onb) root.classList.add('onb');
    root.setAttribute('aria-labelledby', 'brt');
    root.innerHTML = `<div class="bscroll">
        <div class="nav">${onb ? '' : `<button class="back">${svg('back')}Settings</button>`}</div>
        <h1 id="brt">${onb ? 'What do you want to learn?' : 'Add topics'}</h1>
        <p class="lead">${onb ? 'Pick a few, from mainstream to niche, or type any subject. You can rank and change them later.' : 'Pick anything below, or search for something specific.'}</p>
        <div class="search"><div class="sbox">${svg('search')}<input type="search" aria-label="Search topics" placeholder="Search, or type any subject" autocomplete="off" enterkeyhint="done" maxlength="${NAME_MAX}"></div></div>
        <div class="bres"></div>
      </div>
      ${onb ? '<div class="bfoot"><button class="primary go" disabled>Pick at least one</button><button class="link sample">Use the sample topics</button></div>' : ''}`;
    const $ = s => root.querySelector(s);
    const input = $('input'), res = $('.bres'), go = $('.go');

    // Onboarding keeps picks on the page until Continue; Add topics writes each pick at once.
    const picks = new Map(byRank(store.state().topics).map(t => [t.id, entry(t)]));
    const pending = new Map(); // add mode: id -> true/false until the store agrees
    let lastRank = 0, saving = false;
    const isOn = id => (pending.has(id) ? pending.get(id) : picks.has(id));
    const nextRank = () => (lastRank = Math.max(lastRank, ...store.state().topics.map(t => t.rank || 0), 0) + 1);

    function chip(t) {
      const on = isOn(t.id), m = topicMeta(t);
      return `<button data-pick="${esc(t.id)}" aria-pressed="${on}">${on ? svg('check') : `<span class="dot" style="--c:${esc(m.color)}"></span>`}${esc(m.name)}</button>`;
    }
    const group = (title, list) => (list.length ? `<h2 class="sec">${esc(title)}</h2><div class="chips">${list.map(chip).join('')}</div>` : '');
    const customs = () => [...picks.values()].filter(t => !CATALOG.has(t.id));

    function draw() {
      const q = fold(input.value.trim());
      let html = '';
      if (q) {
        const pool = [...TOPICS.map(t => ({ ...t, category: t.cat })), ...customs()];
        const hits = pool.filter(t => fold(t.name).includes(q) || fold(CAT_NAME.get(t.category) || '').includes(q));
        if (!pool.some(t => fold(t.name) === q)) {
          html += `<ul class="group own"><li class="rowli"><button class="row" data-own>${svg('plus')}<span>Add \u201c${esc(input.value.trim())}\u201d as your own topic</span></button></li></ul>`;
        }
        html += hits.length
          ? `<h2 class="sec">${hits.length} match${hits.length > 1 ? 'es' : ''}</h2><div class="chips">${hits.map(chip).join('')}</div>`
          : '<p class="noresult">Not in the list. Add it as your own and Claude will research it tonight, however niche.</p>';
      } else {
        html += group('Your topics', customs());
        html += group('Popular', POPULAR_IDS.map(id => ({ ...CATALOG.get(id), category: CATALOG.get(id).cat })));
        for (const c of CATEGORIES) html += group(c.name, TOPICS.filter(t => t.cat === c.id).map(t => ({ ...t, category: t.cat })));
      }
      res.innerHTML = html;
      footer();
    }

    function footer() {
      if (!go) return;
      const n = picks.size;
      go.disabled = !n || saving;
      go.textContent = saving ? 'Saving' : n ? `Continue with ${n} topic${n > 1 ? 's' : ''}` : 'Pick at least one';
    }

    function paint(id) {
      const on = isOn(id);
      for (const b of res.querySelectorAll(`[data-pick="${CSS.escape(id)}"]`)) {
        b.setAttribute('aria-pressed', String(on));
        b.firstElementChild.outerHTML = on ? svg('check') : `<span class="dot" style="--c:${esc(topicMeta(picks.get(id) || CATALOG.get(id) || { id }).color)}"></span>`;
      }
    }

    function pick(t) {
      const id = t.id, on = isOn(id), name = topicMeta(t).name;
      if (onb) { on ? picks.delete(id) : picks.set(id, entry(t)); paint(id); footer(); return; }
      if (on) {
        if (store.state().topics.length < 2) { ctx.toast('Keep at least one topic'); return; }
        pending.set(id, false); quiet(store.removeTopic(id)); ctx.toast(`${name} removed`);
      } else {
        pending.set(id, true); picks.set(id, entry(t));
        quiet(store.addTopic({ ...entry(t), rank: nextRank() }));
        ctx.toast(`${name} added, research starts tonight`);
      }
      paint(id);
    }

    function addOwn() {
      const name = input.value.trim().replace(/\s+/g, ' ').slice(0, NAME_MAX);
      if (!name) return;
      const t = { id: customId(name), name, category: null, custom: true };
      input.value = '';
      if (!isOn(t.id)) pick(t);
      draw();
      if (onb) ctx.toast(`\u201c${name}\u201d added`);
    }

    async function finish(list) {
      if (saving) return;
      if (!store.state().loaded.settings) { ctx.toast('Still loading. Try again in a moment.'); return; }
      saving = true; footer();
      const have = new Set(store.state().topics.map(t => t.id));
      try {
        await Promise.all(list.filter(t => !have.has(t.id)).map(t => store.addTopic({ ...t, rank: nextRank() })));
        await store.saveSettings({ onboarded: true });
        ctx.show('feed');
      } catch {
        saving = false; footer();
      }
    }

    res.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-own')) return addOwn();
      const id = b.dataset.pick;
      if (id) pick(picks.get(id) || { ...CATALOG.get(id), category: CATALOG.get(id).cat });
    });
    input.addEventListener('input', draw);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); input.blur(); } });
    $('.back')?.addEventListener('click', () => ctx.show('settings'));
    go?.addEventListener('click', () => finish([...picks.values()]));
    $('.sample')?.addEventListener('click', () => {
      const list = [...picks.values()];
      for (const id of SAMPLE_TOPIC_IDS) if (!picks.has(id)) list.push(entry({ ...CATALOG.get(id), category: CATALOG.get(id).cat }));
      finish(list);
    });

    draw();
    ctx.listen(kind => {
      if (kind !== 'topics' || onb) return;
      const stored = new Map(store.state().topics.map(t => [t.id, entry(t)]));
      for (const [id, want] of pending) if (stored.has(id) === want) pending.delete(id);
      const changed = new Set([...picks.keys(), ...stored.keys()]);
      picks.clear();
      stored.forEach((v, k) => picks.set(k, v));
      changed.forEach(paint);
    });
    off = null;
  },
  unmount() { off?.(); off = null; },
});
