import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MENU, GENERAL_IDS, SUBJECT_IDS } from '../../app/js/art/menu.js';
import { D } from '../../app/js/art/drawings/index.js';
import { VARS, GRAIN } from '../../app/js/art/core.js';
import { A } from '../../app/js/art/motion.js';
import { resolveArt, artSVG, lookFor, bigSize, hash } from '../../app/js/art/render.js';
import { topicMeta } from '../../app/js/catalog.js';

const ORANGE = topicMeta({ id: 'negotiation' });
const YELLOW = topicMeta({ id: 'business-rules' });
const CUSTOM = topicMeta({ id: 'x', custom: true, name: 'X' });

test('every menu drawing has code, and nothing else does', () => {
  assert.deepEqual(Object.keys(D).sort(), MENU.map(m => m.id).sort());
  for (const id of Object.keys(A)) assert.ok(MENU.some(m => m.id === id), `motion ${id}`);
  for (const id of Object.keys(GRAIN)) assert.ok(MENU.some(m => m.id === id), `grain ${id}`);
});

test('all 59 drawings render on orange, yellow and custom gray, general ones in all four colors (Review Focus 5)', () => {
  for (const meta of [ORANGE, YELLOW, CUSTOM]) {
    for (const id of SUBJECT_IDS) {
      const s = artSVG(resolveArt({ id: 'x-' + id, drawing: id, big: '1974' }, meta));
      assert.ok(typeof s === 'string' && s.length > 20, `${id} on ${meta.color}`);
    }
    for (const id of GENERAL_IDS) for (const variant of VARS) {
      const art = resolveArt({ id: 'x-' + id, drawing: 'none', big: '1974' }, meta, { force: id, variant });
      assert.equal(art.d, id); assert.equal(art.v, variant);
      assert.ok(artSVG(art).length > 20, `${id}/${variant} on ${meta.color}`);
    }
  }
});

test('on yellow, white lines turn dark (ink rule)', () => {
  const all = [
    ...SUBJECT_IDS.map(id => resolveArt({ id: 'y-' + id, drawing: id, big: '1974' }, YELLOW)),
    ...GENERAL_IDS.flatMap(id => VARS.map(variant => resolveArt({ id: 'y-' + id, big: '1974' }, YELLOW, { force: id, variant }))),
  ];
  for (const art of all) {
    assert.equal(art.dark, true);
    const s = artSVG(art);
    assert.ok(!s.includes('"#fff"'), `${art.d} keeps a white line`);
    assert.doesNotMatch(s, /ffe7d6/i, art.d);
  }
  assert.equal(resolveArt({ id: 'a' }, ORANGE).dark, false);
});

test('ink rule palettes: culture accent on yellow, dark lines for tone and glass', () => {
  const at = variant => resolveArt({ id: 'p' }, YELLOW, { force: 'orbs', variant }).x.p;
  assert.equal(at('accent').mid, '#C93A22');
  assert.equal(at('tone').line, '#141414');
  assert.equal(at('glass').line, '#141414');
  assert.equal(resolveArt({ id: 'p' }, ORANGE, { force: 'orbs', variant: 'tone' }).x.p.line, '#ffffff');
});

test('a subject drawing is used as is; anything else gets a general backdrop (Review Focus 2)', () => {
  const t = resolveArt({ id: 'c1', drawing: 'tokens' }, ORANGE);
  assert.equal(t.d, 'tokens'); assert.equal(t.v, null); assert.equal(t.x.p, undefined);
  for (const drawing of ['none', undefined, 'rocket', 7, 'orbs', null, { id: 'tokens' }]) {
    const a = resolveArt({ id: 'c1', drawing }, ORANGE);
    assert.ok(GENERAL_IDS.includes(a.d), String(drawing)); assert.ok(VARS.includes(a.v), String(drawing));
    assert.ok(artSVG(a).length > 20);
  }
  assert.deepEqual(resolveArt({ id: 'c1' }, ORANGE), resolveArt({ id: 'c1' }, ORANGE), 'same card, same backdrop');
  assert.equal(resolveArt({ id: 'c1' }, ORANGE).seed, resolveArt({ id: 'c1' }, ORANGE).d + 'c1');
});

test('backdrops spread: 2,000 cards use all 48 backdrop and color pairs', () => {
  const pairs = new Set();
  for (let i = 0; i < 2000; i++) { const a = resolveArt({ id: 'card-' + i }, ORANGE); pairs.add(a.d + '/' + a.v); }
  assert.equal(pairs.size, 48);
  assert.equal(hash('a'), 0xe40c292c, 'FNV-1a');
});

test('looks follow the topic family, history drawings take the archive look', () => {
  assert.equal(lookFor('tech', 'tokens'), 'numeric');
  assert.equal(lookFor('business', 'flow'), 'editorial');
  assert.equal(lookFor('mind', 'soft'), 'soft');
  assert.equal(lookFor('culture', 'painted'), 'gallery');
  assert.equal(lookFor('science', 'helix'), '');
  assert.equal(lookFor('tech', 'map'), 'archive');
  assert.equal(lookFor('money', 'stamp'), 'archive');
  assert.equal(lookFor('custom', 'orbs'), '');
  assert.equal(resolveArt({ id: 'h', drawing: 'stamp' }, ORANGE).look, 'archive');
});

test('the big word size follows its length', () => {
  assert.equal(bigSize('4'), 120);
  assert.equal(bigSize('Middle'), 72);
  assert.equal(bigSize('50/30/20'), 60);
  assert.equal(bigSize('¾'), 120);
  assert.equal(bigSize('C₆H₆'), 100);
  assert.equal(bigSize(''), 120);
});

test('card text a drawing prints stays text (Review Focus 1)', () => {
  const meta = topicMeta({ id: 'x', custom: true, name: '<b>x</b>' });
  for (const drawing of ['stamp', 'timeline', 'letter']) {
    const s = artSVG(resolveArt({ id: 'h-' + drawing, drawing, big: '<img src=x onerror=1>' }, meta));
    assert.ok(!s.includes('<img'), drawing); assert.ok(!s.includes('<b>'), drawing);
  }
  assert.match(artSVG(resolveArt({ id: 'h', drawing: 'stamp', big: '1974' }, meta)), /&lt;B&gt;X&lt;\/B&gt;/);
});
