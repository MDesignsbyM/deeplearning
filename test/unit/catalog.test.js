import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIES, TOPICS, SAMPLE_TOPIC_IDS, POPULAR_IDS, topicMeta, slug } from '../../app/js/catalog.js';

// WCAG 2.1 contrast ratio.
function lum(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const full = h => (h.length === 4 ? '#' + [...h.slice(1)].map(c => c + c).join('') : h);
const contrast = (a, b) => { const [x, y] = [lum(full(a)), lum(full(b))].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('size and shape', () => {
  assert.ok(TOPICS.length >= 300, `${TOPICS.length} topics`);
  assert.ok(CATEGORIES.length >= 10);
  assert.equal(new Set(TOPICS.map(t => t.id)).size, TOPICS.length, 'ids are unique');
  for (const t of TOPICS) { assert.match(t.id, /^[a-z0-9-]{2,40}$/); assert.ok(CATEGORIES.some(c => c.id === t.cat), t.id); }
  for (const id of SAMPLE_TOPIC_IDS) assert.ok(TOPICS.some(t => t.id === id), id);
  for (const c of CATEGORIES) assert.ok(TOPICS.filter(t => t.cat === c.id).length >= 10, `${c.name} has at least 10 topics`);
});

test('popular group: 20 known topics from at least 6 categories', () => {
  assert.equal(POPULAR_IDS.length, 20); assert.equal(new Set(POPULAR_IDS).size, 20);
  for (const id of POPULAR_IDS) assert.ok(TOPICS.some(t => t.id === id), id);
  assert.ok(new Set(POPULAR_IDS.map(id => TOPICS.find(t => t.id === id).cat)).size >= 6);
});

test('every category and topic color passes WCAG AA with its ink', () => {
  for (const c of CATEGORIES) {
    assert.match(c.color, /^#[0-9A-F]{6}$/i); assert.ok(['#fff', '#000'].includes(c.ink));
    assert.ok(contrast(c.color, c.ink) >= 4.5, `${c.name} ${contrast(c.color, c.ink).toFixed(2)}`);
  }
  for (const t of TOPICS.filter(t => t.color)) assert.ok(contrast(t.color, t.ink) >= 4.5, t.id);
});

test('topicMeta: catalog colors, per-topic colors, neutral for custom and unknown', () => {
  assert.deepEqual(topicMeta({ id: 'negotiation' }), { name: 'Negotiation', color: '#C2401F', ink: '#fff', categoryName: 'Business & work', fam: 'business' });
  assert.equal(topicMeta({ id: 'business-rules' }).color, '#F2B600');
  assert.equal(topicMeta({ id: 'business-rules' }).ink, '#000');
  assert.deepEqual(topicMeta({ id: 'custom-x', name: 'X', custom: true }), { name: 'X', color: '#3D3D3D', ink: '#fff', categoryName: 'Your topics', fam: 'custom' });
  assert.equal(topicMeta({ id: 'gone-topic', name: 'Gone' }).color, '#3D3D3D');
  assert.equal(topicMeta({ id: 'gone-topic', name: 'Gone' }).name, 'Gone');
});

test('topicMeta names the topic family the art looks follow (aesthetic pass)', () => {
  assert.equal(topicMeta({ id: 'negotiation' }).fam, 'business');
  assert.equal(topicMeta({ id: 'artificial-intelligence' }).fam, 'tech');
  assert.equal(topicMeta({ id: 'x', custom: true, name: 'X' }).fam, 'custom');
  assert.equal(topicMeta({ id: 'gone-topic', name: 'Gone' }).fam, 'custom');
  assert.equal(topicMeta({ id: 'retired-topic', name: 'Retired', category: 'science' }).fam, 'science');
});

test('slug', () => {
  assert.equal(slug('Quantum Gardening!'), 'quantum-gardening');
  assert.equal(slug('  Café & Crème '), 'cafe-and-creme');
  assert.ok(slug('x'.repeat(60)).length <= 40);
});

test('a topic no longer in the catalog keeps its stored category color', () => {
  assert.deepEqual(topicMeta({ id: 'retired-topic', name: 'Retired', category: 'science' }),
    { name: 'Retired', color: '#3A3F9E', ink: '#fff', categoryName: 'Science', fam: 'science' });
  assert.equal(topicMeta({ id: 'custom-y', name: 'Y', custom: true, category: 'science' }).color, '#3D3D3D');
});
