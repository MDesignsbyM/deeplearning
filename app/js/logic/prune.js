// What a run deletes to stay under the storage limits.
const DAY_MS = 864e5;
const ms = s => { const t = Date.parse(s ?? ''); return Number.isNaN(t) ? null : t; };
const olderThan = (s, now, days) => { const t = ms(s); return t !== null && now - t > days * DAY_MS; };

export function pruneCandidates({ now, cards = [], runs = [], requests = [] }) {
  return {
    cards: cards
      .filter(c => c.seen && c.reaction !== 'like' && !c.saved && olderThan(c.lastShownAt ?? c.seenAt, now, 30))
      .map(c => c.id),
    runs: runs.filter(r => olderThan(r.startedAt, now, 90)).map(r => r.id),
    requests: requests.filter(r => r.done && olderThan(r.doneAt, now, 30)).map(r => r.id),
  };
}
