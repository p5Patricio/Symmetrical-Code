import { BLOOM } from '../flute/profiles';
import type { FlowerPose } from './stage';

/** The flower turned toward the visitor: half open on arrival, in full bloom at the end. */
const START = { bud: 0.62, spin: 0, tilt: 1.0, scale: 1.12 };
const END = { bud: 0, spin: 1.1, tilt: 1.02, scale: 1.42 };

const smooth = (k: number) => k * k * (3 - 2 * k);

/** `progress` runs from 0 to 1 while the service hero is pinned. */
export const poseAt = (progress: number): FlowerPose => {
  const k = smooth(Math.min(1, Math.max(0, progress)));
  const mix = (key: keyof typeof START) => START[key] + (END[key] - START[key]) * k;
  return {
    bud: mix('bud'),
    spin: mix('spin'),
    tilt: mix('tilt'),
    scale: mix('scale'),
    x: BLOOM.wide.x * 2 - 1,
    y: 1 - BLOOM.wide.y * 2,
  };
};

const matches = (query: string) =>
  typeof window.matchMedia === 'function' && window.matchMedia(query).matches;

const supportsWebGL = () => {
  try {
    const probe = document.createElement('canvas');
    return Boolean(probe.getContext('webgl2') ?? probe.getContext('webgl'));
  } catch {
    return false;
  }
};

/** The live flower needs room beside the text and enough GPU/memory. */
export const shouldLoadLiveFlower = () => {
  if (!matches('(min-width: 1024px)')) return false;
  if (matches('(prefers-reduced-motion: reduce)')) return false;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  return (memory === undefined || memory >= 4) && supportsWebGL();
};
