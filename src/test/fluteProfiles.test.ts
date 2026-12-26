import { describe, expect, it } from 'vitest';
import {
  BLOOM,
  IN_VIEW,
  bloomProfile,
  channelProfile,
  releaseBorders,
  shutterProfile,
} from '../lib/flute/profiles';
import { createFrame, type FluteFrame } from '../lib/flute/scene';

const H = 900;

/** Glass of a column clipped to the canvas, as sorted [top, bottom] pairs. */
const visible = (frame: FluteFrame, i: number) =>
  [0, 2]
    .map((k) => [frame.segs[i * 4 + k], frame.segs[i * 4 + k + 1]].map((v) => Math.min(H, Math.max(0, v))))
    .filter(([top, bottom]) => bottom - top > 0.5)
    .sort((a, b) => a[0] - b[0]);

describe('channelProfile', () => {
  it.each([
    [1440, 0, false],
    [1440, 0.5, false],
    [1440, 0, true],
    [390, 0, false],
    [390, 0.6, true],
  ])('looks the same turned 180° (width %i, close %f, mirror %s)', (width, close, mirror) => {
    const frame = createFrame();
    channelProfile(frame, { width, height: H, close, mirror });
    for (let i = 0; i < frame.count; i++) {
      const turned = visible(frame, frame.count - 1 - i)
        .map(([top, bottom]) => [H - bottom, H - top])
        .sort((a, b) => a[0] - b[0]);
      const own = visible(frame, i);
      expect(own).toHaveLength(turned.length);
      own.flat().forEach((v, k) => expect(v).toBeCloseTo(turned.flat()[k], 1));
    }
  });

  it.each([1440, 390])('covers the whole canvas once closed (width %i)', (width) => {
    const frame = createFrame();
    channelProfile(frame, { width, height: H, close: 1 });
    for (let i = 0; i < frame.count; i++) {
      const covered = visible(frame, i).reduce((sum, [top, bottom]) => sum + bottom - top, 0);
      expect(covered).toBeGreaterThan(H - 1);
    }
  });
});

describe('releaseBorders', () => {
  const closedGlass = (seen: { above?: number; below?: number }) => {
    const frame = createFrame();
    channelProfile(frame, { width: 1440, height: H, close: 1, mirror: true });
    releaseBorders(frame, { height: H, mirror: true, ...seen });
    return Array.from({ length: frame.count }, (_, i) => visible(frame, i));
  };

  it('keeps glass on the borders that are out of view', () => {
    closedGlass({}).forEach((column) => {
      expect(column[0][0]).toBe(0);
      expect(column.at(-1)![1]).toBe(H);
    });
  });

  it('ends every column in its own step, away from a border in view', () => {
    const tops = closedGlass({ above: IN_VIEW }).map((column) => Math.round(column[0][0]));
    const feet = closedGlass({ below: IN_VIEW }).map((column) => Math.round(column.at(-1)![1]));
    expect(Math.min(...tops)).toBeGreaterThan(0);
    expect(Math.max(...feet)).toBeLessThan(H);
    expect(new Set(tops).size).toBe(tops.length);
    expect(new Set(feet).size).toBe(feet.length);
  });

  it('lets go little by little, not at once', () => {
    const far = (above: number) => closedGlass({ above })[0][0][0];
    expect(far(4)).toBe(0);
    expect(far(120)).toBeGreaterThan(far(60));
    expect(far(120)).toBeLessThan(far(IN_VIEW));
  });

  it('keeps the picture the same turned 180° with both borders in view', () => {
    const columns = closedGlass({ above: IN_VIEW, below: IN_VIEW });
    columns.forEach((column, i) => {
      const twin = columns[columns.length - 1 - i];
      expect(column[0][0]).toBeCloseTo(H - twin.at(-1)![1], 1);
    });
  });
});

describe('bloomProfile', () => {
  const glass = (width: number, open: number) => {
    const frame = createFrame();
    bloomProfile(frame, { width, height: H, open });
    return Array.from({ length: frame.count }, (_, i) =>
      visible(frame, i).reduce((sum, [top, bottom]) => sum + bottom - top, 0),
    );
  };

  it('leaves the flower uncovered and opens further with the scroll', () => {
    const at = Math.floor(BLOOM.wide.x * 12);
    expect(glass(1440, 0)[at]).toBeLessThan(H * 0.6);
    expect(glass(1440, 1)[at]).toBeLessThan(glass(1440, 0)[at]);
  });

  it('clears the text side once the flower is open', () => {
    expect(glass(1440, 1).slice(0, 6)).toEqual([0, 0, 0, 0, 0, 0]);
  });
});

describe('shutterProfile', () => {
  /** The picture stands on the axis of the glass: seven columns on wide screens, six on narrow ones. */
  const wide = { width: 1440, height: H, columns: 12, first: 5, x: (1440 * 8.5) / 12, y: 482, size: 520 };
  const narrow = { width: 390, height: 420, columns: 6, first: 0, x: 195, y: 242, size: 290 };
  const glass = (options: typeof wide, shut: number) => {
    const frame = createFrame();
    shutterProfile(frame, { ...options, shut });
    return frame;
  };
  /** Clear space of a column between its hanging and its rising glass. */
  const gap = (frame: FluteFrame, i: number) => [frame.segs[i * 4 + 1], frame.segs[i * 4 + 2]];

  it.each([wide, narrow])('leaves the picture clear while it is open ($width px)', (options) => {
    const frame = glass(options, 0);
    const col = options.width / options.columns;
    const middle = Math.floor(options.x / col);
    const [top, bottom] = gap(frame, middle);
    expect(top).toBeLessThan(options.y - options.size * 0.48);
    expect(bottom).toBeGreaterThan(options.y + options.size * 0.48);
  });

  it.each([wide, narrow])('covers everything on its side once shut ($width px)', (options) => {
    const frame = glass(options, 1);
    for (let i = options.first; i < options.columns; i++) {
      const [top, bottom] = gap(frame, i);
      expect(bottom - top).toBeLessThan(0.5);
      expect(frame.segs[i * 4]).toBeLessThan(0);
      expect(frame.segs[i * 4 + 3]).toBeGreaterThan(options.height);
    }
  });

  it.each([0, 0.4, 1])('never puts glass on the side of the text (shut %f)', (shut) => {
    const frame = glass(wide, shut);
    for (let i = 0; i < wide.first; i++) expect(Array.from(frame.segs.slice(i * 4, i * 4 + 4))).toEqual([0, 0, 0, 0]);
  });

  it.each([0, 0.3, 0.7])('looks the same turned 180° around the picture (shut %f)', (shut) => {
    const frame = glass(wide, shut);
    for (let i = wide.first; i < wide.columns; i++) {
      const [top] = gap(frame, i);
      const [, twin] = gap(frame, wide.first + wide.columns - 1 - i);
      expect(wide.y - top).toBeCloseTo(twin - wide.y, 1);
    }
  });
});
