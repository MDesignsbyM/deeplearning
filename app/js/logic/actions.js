// Patches a reaction or a view applies to a card or topic document.
// Each returns only the fields that change.
import { startReview, advanceReview } from './review.js';

const iso = ms => new Date(ms).toISOString();
const WEEK_MS = 7 * 864e5;
const KEEP = 10;

const keepReview = (card, now) => ({ inReview: true, review: card.inReview && card.review ? card.review : startReview(now) });
const dropReview = { inReview: false, review: null };

export function likePatch(card, now) {
  return { reaction: 'like', reactedAt: iso(now), ...keepReview(card, now) };
}

export function unlikePatch(card) {
  return { reaction: null, reactedAt: null, ...(card.saved ? {} : dropReview) };
}

export function savePatch(card, now) {
  return { saved: true, savedAt: iso(now), ...keepReview(card, now) };
}

export function unsavePatch(card) {
  return { saved: false, savedAt: null, ...(card.reaction === 'like' ? {} : dropReview) };
}

export function lessPatch(card, now) {
  return {
    reaction: 'less', reactedAt: iso(now),
    ...(card.seen ? {} : { seen: true, seenAt: iso(now) }),
    lastShownAt: iso(now),
    ...(card.saved ? {} : dropReview),
  };
}

// kind: how the feed showed it ('fresh', 'review' or 'encore').
export function shownPatch(card, kind, now) {
  const patch = {};
  if (kind === 'fresh' && !card.seen) Object.assign(patch, { seen: true, seenAt: iso(now) });
  patch.lastShownAt = iso(now);
  if (kind === 'review' && card.inReview) {
    const next = advanceReview(card.review, now);
    if (next) patch.review = next;
    else Object.assign(patch, dropReview);
  }
  return patch;
}

// Records a like or less on the topic: the last 7 days, at most 10 entries.
export function topicReactionPatch(topic, kind, now) {
  const field = kind === 'like' ? 'likedAt' : 'lessAt';
  const kept = (topic[field] || [])
    .filter(t => { const ms = Date.parse(t); return !Number.isNaN(ms) && now - ms < WEEK_MS; })
    .sort((a, b) => Date.parse(a) - Date.parse(b));
  return { [field]: [...kept, iso(now)].slice(-KEEP) };
}
