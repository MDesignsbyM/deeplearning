// Spaced review: liked and saved cards come back after 1, 3, 7 and 21 days.
export const INTERVALS_DAYS = [1, 3, 7, 21];
const DAY_MS = 864e5;

const at = (now, step) => ({ step, due: new Date(now + INTERVALS_DAYS[step] * DAY_MS).toISOString() });

export function startReview(now) {
  return at(now, 0);
}

// Next step after a review card was shown; null once the last step is done.
export function advanceReview(review, now) {
  const next = (review?.step ?? -1) + 1;
  return next < INTERVALS_DAYS.length ? at(now, next) : null;
}

export function isDue(review, now) {
  const t = Date.parse(review?.due ?? '');
  return !Number.isNaN(t) && now >= t;
}
