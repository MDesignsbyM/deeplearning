// Checks a card written by the night run against the card rules.
// Returns a list of error codes; an empty list means the card is fine.
import { isDrawingValue } from '../art/menu.js';
import { year } from '../art/core.js';

const len = s => (typeof s === 'string' ? [...s.trim()].length : 0);
const EM_DASH = '\u2014';

function strings(value, out = []) {
  if (typeof value === 'string') out.push(value);
  else if (Array.isArray(value)) value.forEach(v => strings(v, out));
  else if (value && typeof value === 'object') Object.values(value).forEach(v => strings(v, out));
  return out;
}

function httpsHost(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' ? u.hostname.replace(/^www\./, '') : null;
  } catch { return null; }
}

export function validateCard(card, { topicIds }) {
  const errors = [];
  if (!topicIds.includes(card.topicId)) errors.push('topic');
  if (len(card.big) < 1 || len(card.big) > 8) errors.push('big-length');
  if (!Number.isInteger(card.minutes) || card.minutes < 1 || card.minutes > 6) errors.push('minutes');
  if (len(card.title) < 1 || len(card.title) > 70) errors.push('title-length');
  if (len(card.hook) < 1 || len(card.hook) > 260) errors.push('hook-length');
  if (len(card.angle) < 1) errors.push('angle');
  if (!isDrawingValue(card.drawing)) errors.push('drawing');
  // Stamp and timeline read their year from big, as the drawings do (night-run.md).
  if ((card.drawing === 'stamp' || card.drawing === 'timeline') && year(card) === null) errors.push('drawing-year');
  const sections = Array.isArray(card.sections) ? card.sections : [];
  if (sections.length < 2 || sections.length > 6) errors.push('sections-count');
  if (sections.some(s => len(s?.heading) < 1 || len(s?.body) < 1)) errors.push('section-text');
  const sources = Array.isArray(card.sources) ? card.sources : [];
  if (sources.length < 2) errors.push('sources-count');
  const hosts = sources.map(s => httpsHost(s?.url));
  if (hosts.some(h => h === null)) errors.push('source-url');
  if (sources.length >= 2 && new Set(hosts.filter(Boolean)).size < 2) errors.push('sources-hosts');
  if (strings(card).some(s => s.includes(EM_DASH))) errors.push('dash');
  return errors;
}
