import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateCard } from '../../app/js/logic/validate.js';

const good = JSON.parse(readFileSync(new URL('../fixtures/good-card.json', import.meta.url)));
const opts = { topicIds: ['negotiation'] };

test('a good card passes', () => assert.deepEqual(validateCard(good, opts), []));

test('a card carries a drawing from the menu, or "none" (aesthetic pass)', () => {
  const { drawing, ...bare } = good;
  assert.equal(drawing, 'balance');
  assert.ok(validateCard(bare, opts).includes('drawing'), 'missing');
  assert.ok(validateCard({ ...good, drawing: 'orbs' }, opts).includes('drawing'), 'a general backdrop is not picked by the run');
  assert.ok(validateCard({ ...good, drawing: 'rocket' }, opts).includes('drawing'), 'unknown');
  assert.deepEqual(validateCard({ ...good, drawing: 'none' }, opts), []);
});

test('a longer deep dive passes: 6 sections, 6 minutes (owner, 2026-12-24: simpler, longer text)', () => {
  const sections = [...good.sections, ...good.sections];
  assert.equal(sections.length, 6);
  assert.deepEqual(validateCard({ ...good, sections, minutes: 6 }, opts), []);
});

for (const [patch, code] of [
  [{ topicId: 'nope' }, 'topic'],
  [{ big: '123456789' }, 'big-length'],
  [{ big: '' }, 'big-length'],
  [{ minutes: 7 }, 'minutes'],
  [{ minutes: 0 }, 'minutes'],
  [{ minutes: 2.5 }, 'minutes'],
  [{ title: 'x'.repeat(71) }, 'title-length'],
  [{ hook: 'x'.repeat(261) }, 'hook-length'],
  [{ angle: '' }, 'angle'],
  [{ sections: good.sections.slice(0, 1) }, 'sections-count'],
  [{ sections: [...good.sections, ...good.sections, good.sections[0]] }, 'sections-count'],
  [{ sections: [good.sections[0], { heading: '', body: 'x' }] }, 'section-text'],
  [{ sources: good.sources.slice(0, 1) }, 'sources-count'],
  [{ sources: [good.sources[0], { title: 'x', url: 'http://example.com' }] }, 'source-url'],
  [{ sources: [good.sources[0], { title: 'x', url: 'javascript:alert(1)' }] }, 'source-url'],
  [{ sources: [good.sources[0], { ...good.sources[0], title: 'Other page' }] }, 'sources-hosts'],
  [{ hook: 'A point \u2014 with a dash' }, 'dash'],
  [{ sections: [good.sections[0], { heading: 'Why \u2014 now', body: 'x' }] }, 'dash'],
]) test(`rejects ${code}: ${JSON.stringify(patch).slice(0, 40)}`, () => assert.ok(validateCard({ ...good, ...patch }, opts).includes(code)));

// Final review, finding 3: the year rule was only in the night-run prompt; the run broke it once (the Ford card).
test('stamp and timeline need a four-digit year in big, as the drawings read it', () => {
  assert.ok(validateCard({ ...good, drawing: 'timeline', big: '93 min' }, opts).includes('drawing-year'));
  assert.ok(validateCard({ ...good, drawing: 'stamp', big: '1913s' }, opts).includes('drawing-year'));
  assert.deepEqual(validateCard({ ...good, drawing: 'timeline', big: '1913' }, opts), []);
  assert.deepEqual(validateCard({ ...good, drawing: 'stamp', big: '1885' }, opts), []);
  assert.deepEqual(validateCard({ ...good, drawing: 'map', big: '93 min' }, opts), []);
});
