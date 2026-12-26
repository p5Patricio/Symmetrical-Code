import { createFollower } from '../lib/flute/follow';
import { mountFlute } from '../lib/flute/mount';
import { IN_VIEW, channelProfile, ramp, releaseBorders, smooth } from '../lib/flute/profiles';
import { setVar } from '../lib/flute/setVar';

/** The hero played backwards and mirrored: closed glass opens to leave room for the visitor. */
export function startClosing(section: HTMLElement): () => void {
  const follow = { arrived: createFollower(), above: createFollower(), below: createFollower() };

  return mountFlute(section.querySelector<HTMLElement>('[data-flute]')!, (frame, { width, height, dt, still }) => {
    const box = section.getBoundingClientRect();
    const view = window.innerHeight;
    const arrived = still ? 1 : follow.arrived(ramp(0.75, 0.05, box.top / view), dt);
    channelProfile(frame, { width, height, close: 1 - arrived, mirror: true });
    releaseBorders(frame, {
      height,
      above: still ? IN_VIEW : follow.above(Math.max(0, box.top), dt),
      below: still ? IN_VIEW : follow.below(Math.max(0, view - box.bottom), dt),
      mirror: true,
    });
    frame.gain = 1;
    frame.markBox = [0, 0, 1];
    setVar(section, '--in', smooth(0.45, 0.95, arrived));
  });
}
