// Run kinds and the one-line run summary shown in settings.
const HOUR_MS = 3600e3;

function localHour(now, timeZone) {
  try {
    return Number(new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', hourCycle: 'h23' }).format(now));
  } catch { return null; }
}

// The main task's run counts as manual when started outside 00:00 to 03:00 local time.
export function runKind(taskKind, now, timeZone) {
  if (taskKind !== 'night' || !timeZone) return taskKind;
  const h = localHour(now, timeZone);
  return h !== null && h >= 3 ? 'manual' : 'night';
}

const plural = n => (n === 1 ? '1 card' : `${n} cards`);

export function formatRun(run, now) {
  if (!run) return 'No research run yet';
  const started = Date.parse(run.startedAt ?? '');
  if (run.status === 'running') return now - started > 2 * HOUR_MS ? 'Last run stopped early' : 'Researching now';
  const label = now - started < 24 * HOUR_MS
    ? (run.kind === 'manual' ? 'Last run' : 'Last night')
    : new Date(started).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const n = run.cardsWritten || 0, cards = plural(n);
  const body = {
    'done': cards,
    'cap-reached': `${cards}, stopped: cap reached`,
    'time-up': `${cards}, stopped: time limit`,
    'pile-full': n > 0 ? `${cards}, pile now full` : 'pile was full',
    'paused': n > 0 ? `${cards}, then paused` : 'paused',
    'failed': n > 0 ? `${cards}, then failed` : 'failed',
  }[run.status] ?? cards;
  return `${label}: ${body}`;
}
