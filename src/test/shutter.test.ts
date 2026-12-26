import { describe, expect, it } from 'vitest';
import { createShutter, type ShutterState } from '../lib/flute/shutter';

/** Runs the shutter over a list of [target, seconds] and returns every frame. */
const play = (script: [target: number, seconds: number][], fps = 60) => {
  const shutter = createShutter();
  const frames: ShutterState[] = [{ ...shutter(0, 0) }];
  for (const [target, seconds] of script) {
    for (let i = 0; i < Math.round(seconds * fps); i++) frames.push({ ...shutter(target, 1 / fps) });
  }
  return frames;
};

describe('createShutter', () => {
  it('rests open and still on the current picture', () => {
    const frames = play([[0, 1]]);
    frames.forEach((frame) => expect(frame).toEqual(frames[0]));
    expect(frames[0]).toMatchObject({ from: 0, mix: 0, shut: 0 });
  });

  it('changes the picture only behind closed glass', () => {
    const frames = play([[1, 2]]);
    const changing = frames.filter((frame) => frame.mix > 0);
    expect(changing.length).toBeGreaterThan(3);
    changing.forEach((frame) => {
      expect([frame.from, frame.to]).toEqual([0, 1]);
      expect(frame.shut).toBeGreaterThan(0.9);
    });
  });

  it.each([
    ['one step', [[1, 1.6]]],
    ['a quick pass over all of them', [[1, 0.1], [2, 0.1], [3, 0.1], [4, 0.1], [5, 1.8]]],
    ['a change of mind while it closes', [[1, 0.2], [0, 1.2]]],
    ['a new target while it opens', [[1, 0.8], [2, 1.8]]],
    ['the way back', [[5, 2], [0, 1.6]]],
  ] as [string, [number, number][]][])('never stays shut once the scroll stops: %s', (_, script) => {
    const last = play(script).at(-1)!;
    expect(last.from).toBe(script.at(-1)![0]);
    expect(last.mix).toBe(0);
    expect(last.shut).toBeLessThan(0.02);
  });

  it('opens again on the same picture when the target comes back in time', () => {
    play([[1, 0.2], [0, 1]]).forEach((frame) => expect([frame.from, frame.mix]).toEqual([0, 0]));
  });

  it('starts, turns back and lands without jerks', () => {
    const shut = play([[1, 0.25], [0, 0.2], [1, 2]], 120).map((frame) => frame.shut);
    const speed = shut.slice(1).map((v, i) => v - shut[i]);
    speed.forEach((v) => expect(Math.abs(v)).toBeLessThan(0.06));
    speed.slice(1).forEach((v, i) => expect(Math.abs(v - speed[i])).toBeLessThan(0.02));
  });

  it('turns the picture without a jump, also when it is replaced', () => {
    const turns = play([[1, 0.25], [0, 0.2], [1, 2]], 120).map((frame) => frame.turnFrom);
    turns.slice(1).forEach((v, i) => {
      const replaced = Math.abs(v) > 0.9 && Math.abs(turns[i]) > 0.9;
      if (!replaced) expect(Math.abs(v - turns[i])).toBeLessThan(0.06);
    });
  });

  it('takes the same time on 60 and 144 Hz screens', () => {
    const openAgain = (fps: number) =>
      play([[1, 2]], fps).findIndex((frame) => frame.from === 1 && frame.shut < 0.1) / fps;
    expect(Math.abs(openAgain(60) - openAgain(144))).toBeLessThan(0.05);
    expect(openAgain(60)).toBeLessThan(1.1);
  });
});
