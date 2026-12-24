// Decides a research run's work: whether to stop, and how many cards
// each topic gets tonight. Shared by the page (allocation bar) and the
// night run's CLI.
import { withDefaults, isPaused } from './settings.js';

export const RECENT_WINDOW_MS = 6 * 3600e3;
const BATCH_MAX = 5;

const byRank = topics => [...topics].sort((a, b) => a.rank - b.rank);

// Each topic's target share of the pile: proportional to (n - i), at least 1.
export function shares(topics, pileTarget) {
  const sorted = byRank(topics);
  const n = sorted.length, sum = n * (n + 1) / 2;
  const out = {};
  sorted.forEach((t, i) => { out[t.id] = Math.max(1, Math.round(pileTarget * (n - i) / sum)); });
  return out;
}

// Splits a topic's count into batches of at most 5, as even as possible, larger first.
export function splitBatches(count) {
  if (count <= 0) return [];
  const k = Math.ceil(count / BATCH_MAX), base = Math.floor(count / k), extra = count % k;
  return Array.from({ length: k }, (_, i) => base + (i < extra ? 1 : 0));
}

// Shares `cap` across topics in proportion to their gaps (largest remainder,
// ties to the higher rank). Topics come in rank order.
function shareCap(cap, gaps) {
  const sum = gaps.reduce((s, g) => s + g.gap, 0);
  const rows = gaps.map((g, i) => {
    const exact = cap * g.gap / sum;
    return { ...g, i, n: Math.floor(exact), rem: exact - Math.floor(exact) };
  });
  let left = cap - rows.reduce((s, r) => s + r.n, 0);
  for (const r of [...rows].sort((a, b) => b.rem - a.rem || a.i - b.i)) {
    if (left <= 0) break;
    r.n += 1; left -= 1;
  }
  return Object.fromEntries(rows.map(r => [r.id, r.n]));
}

export function planRun({ now, settings, topics, unreadCards = [], recentCards = [], openRequests = [] }) {
  const s = withDefaults(settings);
  const listed = byRank(topics || []);
  const ids = new Set(listed.map(t => t.id));
  const unreadBy = {};
  for (const c of unreadCards) if (ids.has(c.topicId)) unreadBy[c.topicId] = (unreadBy[c.topicId] || 0) + 1;
  const unread = Object.values(unreadBy).reduce((a, b) => a + b, 0);
  const recent = recentCards.filter(c => {
    const t = Date.parse(c.createdAt);
    return !Number.isNaN(t) && now - t < RECENT_WINDOW_MS;
  }).length;
  const capRemaining = Math.max(0, s.nightlyCap - recent);
  const stop = reason => ({ action: 'stop', reason, unread, capRemaining });

  if (isPaused(s, now)) return stop('paused');
  if (listed.length === 0) return stop('no-topics');
  if (unread >= s.pileTarget) return stop('pile-full');
  if (capRemaining <= 0) return stop('cap-reached');

  let cap = capRemaining;
  const count = {}, reqIds = {};
  const requests = openRequests
    .filter(r => ids.has(r.topicId))
    .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
  for (const r of requests) {
    if (cap <= 0) break;
    count[r.topicId] = (count[r.topicId] || 0) + 1;
    (reqIds[r.topicId] ||= []).push(r.id);
    cap -= 1;
  }

  const target = shares(listed, s.pileTarget);
  const gaps = listed.map(t => ({ id: t.id, gap: Math.max(0, target[t.id] - (unreadBy[t.id] || 0) - (count[t.id] || 0)) }));
  const sumGaps = gaps.reduce((a, g) => a + g.gap, 0);
  if (cap > 0 && sumGaps > 0) {
    const add = sumGaps <= cap ? Object.fromEntries(gaps.map(g => [g.id, g.gap])) : shareCap(cap, gaps);
    for (const [id, k] of Object.entries(add)) count[id] = (count[id] || 0) + k;
  }

  const batches = [];
  for (const t of listed) {
    splitBatches(count[t.id] || 0).forEach((k, i) => {
      batches.push({ topicId: t.id, count: k, requestIds: i === 0 ? (reqIds[t.id] || []) : [] });
    });
  }
  const total = batches.reduce((a, b) => a + b.count, 0);
  return { action: 'research', unread, capRemaining, total, batches };
}
