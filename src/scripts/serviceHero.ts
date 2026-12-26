import { tonesOf } from '../lib/flute/accent';
import { createFollower } from '../lib/flute/follow';
import { mountFlute } from '../lib/flute/mount';
import { BLOOM, IN_VIEW, bloomProfile, releaseBorders, smooth } from '../lib/flute/profiles';

/**
 * The flower pushes the glass aside as the page scrolls and lends its colour to the
 * columns around it.
 */
export function startServiceHero(hero: HTMLElement): () => void {
  const follow = { open: createFollower(), below: createFollower() };
  const tones = tonesOf(hero.dataset.accent!, hero.dataset.accentDeep!);

  const progress = () => {
    const travel = hero.offsetHeight - window.innerHeight;
    if (travel < 1) return 0;
    return Math.min(1, Math.max(0, -hero.getBoundingClientRect().top / travel));
  };

  return mountFlute(hero.querySelector<HTMLElement>('[data-flute]')!, (frame, { width, height, dt, age, still }) => {
    const under = window.innerHeight - hero.getBoundingClientRect().bottom;
    const spot = width < BLOOM.breakpoint ? BLOOM.narrow : BLOOM.wide;
    bloomProfile(frame, {
      width,
      height,
      open: still ? 0.6 : smooth(0, 1, follow.open(progress(), dt)),
      enter: still ? 1 : Math.min(1, age / 1.5),
    });
    releaseBorders(frame, {
      height,
      below: still ? IN_VIEW : follow.below(Math.max(0, under), dt),
      mirror: true,
    });
    frame.gain = 1;
    frame.accent = { ...tones, box: [width * spot.x, height * spot.y, Math.max(width * 0.3, height * 0.62)] };
  });
}
