import { describe, expect, it } from 'vitest';
import { createFollower } from '../lib/flute/follow';

const run = (frames: number, fps: number, target = 1) => {
  const follow = createFollower();
  follow(0, 0);
  return Array.from({ length: frames }, () => follow(target, 1 / fps));
};

describe('createFollower', () => {
  it('starts on its target, without a first jump', () => {
    expect(createFollower()(0.4, 1 / 60)).toBe(0.4);
  });

  it('glides to a new target instead of jumping, and never passes it', () => {
    const path = run(90, 60);
    expect(path[0]).toBeLessThan(0.2);
    path.forEach((v, i) => expect(v).toBeGreaterThanOrEqual(path[i - 1] ?? 0));
    expect(path.at(-1)).toBe(1);
  });

  it('moves at the same speed on 60 and 144 Hz screens', () => {
    expect(run(12, 60).at(-1)).toBeCloseTo(run(29, 144).at(-1)!, 1);
  });

  it('holds its place when no time has passed', () => {
    const follow = createFollower();
    follow(0, 0);
    const there = follow(1, 1 / 60);
    expect(follow(1, 0)).toBe(there);
  });
});
