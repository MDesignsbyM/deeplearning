// Settings defaults and the 24-hour research pause.
// Times are epoch milliseconds in, ISO strings in storage.

export const DEFAULTS = Object.freeze({
  feedMode: 'scroll',
  pileTarget: 120,
  nightlyCap: 30,
  pausedUntil: null,
  onboarded: false,
  taskUrl: null,
  timeZone: null,
});

const DAY_MS = 24 * 3600e3;

export function withDefaults(doc = {}) {
  const out = { ...DEFAULTS };
  for (const [k, v] of Object.entries(doc || {})) if (v !== undefined) out[k] = v;
  return out;
}

function pausedUntilMs(settings) {
  const t = Date.parse(settings?.pausedUntil ?? '');
  return Number.isNaN(t) ? null : t;
}

export function isPaused(settings, now) {
  const t = pausedUntilMs(settings);
  return t !== null && t > now;
}

export function pauseFor24h(now) {
  return new Date(now + DAY_MS).toISOString();
}

export function remainingMs(settings, now) {
  return isPaused(settings, now) ? pausedUntilMs(settings) - now : 0;
}

export function formatRemaining(ms) {
  const totalMin = Math.floor(ms / 60e3);
  if (totalMin < 1) return 'less than a minute';
  const h = Math.floor(totalMin / 60), m = totalMin % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}
