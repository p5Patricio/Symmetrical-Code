import { scrollBehavior } from './media';

/** Glides to a section of the current page. `home` is the top. */
export function pageScroll(id: string): void {
  if (id === 'home') window.scrollTo({ top: 0, behavior: scrollBehavior() });
  else document.getElementById(id)?.scrollIntoView({ behavior: scrollBehavior() });
}
