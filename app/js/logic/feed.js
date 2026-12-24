// The order of the feed: cards read in the last 48 hours (oldest read first),
// fresh cards mixed by topic weight, due reviews, then Encore (older seen
// cards), each card once.
import { isDue } from './review.js';

export const ENCORE_MIN_AGE_MS = 3 * 864e5;
export const HISTORY_MS = 2 * 864e5;
const WEEK_MS = 7 * 864e5;
const LESS_PROMPT_AT = 3;

const ms = s => { const t = Date.parse(s ?? ''); return Number.isNaN(t) ? null : t; };
const inWeek = (list, now) => (list || []).filter(s => { const t = ms(s); return t !== null && now - t < WEEK_MS; }).length;
const byRank = topics => [...topics].sort((a, b) => a.rank - b.rank);

export function topicWeights(topics, now) {
  const sorted = byRank(topics), n = sorted.length, out = {};
  sorted.forEach((t, i) => {
    out[t.id] = (n - i) * 0.5 ** inWeek(t.lessAt, now) * (inWeek(t.likedAt, now) > 0 ? 1.5 : 1);
  });
  return out;
}

// Smooth weighted round robin over per-topic queues: each pick, every topic
// with cards left gains its weight; the highest wins (ties: better rank) and
// loses the sum of the weights of topics with cards left.
function interleave(queues, order, weights) {
  const cur = Object.fromEntries(order.map(id => [id, 0]));
  const out = [];
  for (;;) {
    const live = order.filter(id => queues[id]?.length);
    if (!live.length) return out;
    const total = live.reduce((s, id) => s + weights[id], 0);
    let best = null;
    for (const id of live) {
      cur[id] += weights[id];
      if (best === null || cur[id] > cur[best]) best = id;
    }
    cur[best] -= total;
    out.push(queues[best].shift());
  }
}

export function buildFeed({ now, topics, cards }) {
  const sorted = byRank(topics || []);
  const listed = new Set(sorted.map(t => t.id));
  const weights = topicWeights(sorted, now);
  const queues = {};
  for (const c of cards) if (!c.seen && listed.has(c.topicId)) (queues[c.topicId] ||= []).push(c);
  for (const q of Object.values(queues)) {
    q.sort((a, b) => (b.requestId ? 1 : 0) - (a.requestId ? 1 : 0) || (ms(a.createdAt) ?? 0) - (ms(b.createdAt) ?? 0));
  }
  // Last time the card was on screen: its first reading, or a later Review, Encore or Less.
  const lastRead = c => Math.max(ms(c.seenAt) ?? -Infinity, ms(c.lastShownAt) ?? -Infinity);
  const history = cards
    .filter(c => c.seen && listed.has(c.topicId) && now - lastRead(c) < HISTORY_MS && !(c.inReview && isDue(c.review, now)))
    .sort((a, b) => lastRead(a) - lastRead(b))
    .map(c => ({ id: c.id, kind: 'read' }));
  const feed = [...history, ...interleave(queues, sorted.map(t => t.id), weights).map(c => ({ id: c.id, kind: 'fresh' }))];
  const used = new Set(feed.map(x => x.id));

  const reviews = cards
    .filter(c => c.inReview && !used.has(c.id) && isDue(c.review, now))
    .sort((a, b) => ms(a.review.due) - ms(b.review.due));
  for (const c of reviews) { feed.push({ id: c.id, kind: 'review' }); used.add(c.id); }

  const shownAt = c => ms(c.lastShownAt) ?? ms(c.seenAt) ?? 0;
  const encore = cards
    .filter(c => c.seen && !c.inReview && c.reaction !== 'less' && listed.has(c.topicId) && !used.has(c.id) && now - shownAt(c) > ENCORE_MIN_AGE_MS)
    .sort((a, b) => shownAt(a) - shownAt(b));
  for (const c of encore) feed.push({ id: c.id, kind: 'encore' });
  return feed;
}

// Topics with 3 or more Lesses in the last 7 days, in rank order.
export function lessPrompt(topics, now) {
  return byRank(topics).filter(t => inWeek(t.lessAt, now) >= LESS_PROMPT_AT).map(t => t.id);
}
