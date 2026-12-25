// Turns a validated batch of cards into storage writes: one card document,
// one deep-dive document per card, the topic's list of covered angles and
// titles (kept after the cards are deleted, for dedupe), and
// the requests the batch served. The op shape is db_write's.
const MAX_ANGLES = 300;
const iso = ms => new Date(ms).toISOString();
const stamp = ms => iso(ms).replace(/[-:T]/g, '').slice(0, 14);

export function buildWriteOps({ runId, now, cards, angles = {}, requests = {} }) {
  const createdAt = iso(now), ops = [], ids = [], skipped = [], newAngles = {}, served = [];
  cards.forEach((c, i) => {
    const id = `${c.topicId}-${stamp(now)}-${String(i).padStart(2, '0')}`;
    ids.push(id);
    ops.push({ op: 'set', path: `cards/${id}`, data: {
      topicId: c.topicId, big: c.big, drawing: c.drawing, minutes: c.minutes, title: c.title, hook: c.hook, angle: c.angle,
      createdAt, runId, requestId: c.requestId ?? null,
      seen: false, saved: false, inReview: false, reaction: null, review: null,
    } });
    ops.push({ op: 'set', path: `deep/${id}`, data: { sections: c.sections, sources: c.sources } });
    (newAngles[c.topicId] ||= []).push({ id, angle: c.angle, title: c.title, createdAt });
    if (c.requestId) served.push(c.requestId);
  });
  for (const [topicId, added] of Object.entries(newAngles)) {
    const doc = angles[topicId];
    if (doc) ops.push({ op: 'update', path: `angles/${topicId}`, ifVersion: doc.version, data: { items: [...(doc.items || []), ...added].slice(-MAX_ANGLES) } });
    else ops.push({ op: 'set', path: `angles/${topicId}`, data: { topicId, items: added.slice(-MAX_ANGLES) } });
  }
  for (const reqId of [...new Set(served)]) {
    const r = requests[reqId];
    if (r) ops.push({ op: 'update', path: `requests/${reqId}`, ifVersion: r.version, data: { done: true, doneAt: createdAt } });
    else skipped.push(reqId);
  }
  return { ops, ids, skipped };
}
