// Screen registry. Each screen module registers itself; main.js mounts one at a time.
//   registerScreen(name, { mount(root, ctx), unmount() })
//   ctx = { store, show, now, opts, listen(fn) -> off, toast(text) }
export const screens = new Map();
export function registerScreen(name, def) { screens.set(name, def); }
