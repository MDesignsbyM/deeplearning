// Small helpers shared by every screen.
const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

// Escape a value before it joins an HTML string.
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ENTITIES[c]);

// A link target only if it is an https URL; anything else is not a link.
export function safeUrl(u) {
  if (typeof u !== 'string') return null;
  try {
    const url = new URL(u.trim());
    return url.protocol === 'https:' ? url.href : null;
  } catch { return null; }
}

export const iso = ms => new Date(ms).toISOString();
export const $ = (sel, root = document) => root.querySelector(sel);
