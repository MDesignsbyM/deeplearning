// The title bar of a Settings-style screen turns frosted, with the title in it, once the screen scrolls past 30px.
const BAR_AT_PX = 30;

export function navBar(root) {
  const nav = root.querySelector('.nav');
  if (!nav) return;
  const sync = () => nav.classList.toggle('bar', root.scrollTop > BAR_AT_PX);
  root.addEventListener('scroll', sync, { passive: true });
  sync();
}
