import { createFollower } from '../lib/flute/follow';
import { mountFlute } from '../lib/flute/mount';
import { IN_VIEW, channelProfile, ramp, releaseBorders, smooth } from '../lib/flute/profiles';
import { setVar } from '../lib/flute/setVar';

/**
 * Scrolling closes the glass, the light behind it resolves into the logo, and the logo
 * lets out the name: CODE opens until it measures exactly the same as SYMMETRICAL.
 */
export function startHero(section: HTMLElement): () => void {
  const mark = section.querySelector<HTMLImageElement>('.hero__mark')!;
  const follow = createFollower();

  return mountFlute(
    section.querySelector<HTMLElement>('[data-flute]')!,
    (frame, { width, height, dt, age, still }) => {
      const travel = section.offsetHeight - height;
      const scrolled = still || travel < 1 ? 0 : ramp(0, travel, -section.getBoundingClientRect().top);
      const progress = still ? 0 : follow(scrolled, dt);

      channelProfile(frame, {
        width,
        height,
        close: ramp(0.04, 0.42, progress),
        enter: still ? 1 : Math.min(1, age / 1.5),
      });
      releaseBorders(frame, { height, below: still ? IN_VIEW : 0 });
      frame.mark = smooth(0.34, 0.62, progress);
      frame.flat = smooth(0.42, 0.66, progress);
      frame.gain = 1;
      // The light forms the logo exactly where the page will lay the real SVG.
      frame.markBox = [
        mark.offsetLeft + mark.offsetWidth / 2,
        mark.offsetTop + mark.offsetHeight / 2,
        Math.min(mark.offsetWidth, mark.offsetHeight),
      ];
      setVar(section, '--out', smooth(0.02, 0.19, progress));
      setVar(section, '--mark', smooth(0.645, 0.665, progress));
      setVar(section, '--name', ramp(0.6, 0.8, progress));
      setVar(section, '--open', smooth(0.7, 0.92, progress));
    },
    { markSrc: mark.src },
  );
}
