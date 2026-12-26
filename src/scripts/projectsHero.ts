import { setVar } from '../lib/flute/setVar';
import { prefersStill } from './media';

/** The columns slide back into their edges while the hero leaves the screen. */
export function startProjectsHero(hero: HTMLElement): void {
  if (prefersStill()) return;
  let frame = 0;
  const update = () => {
    frame = 0;
    setVar(hero, '--out', Math.min(1, window.scrollY / window.innerHeight));
  };
  window.addEventListener(
    'scroll',
    () => {
      if (!frame) frame = requestAnimationFrame(update);
    },
    { passive: true },
  );
}
