import type { FluteFrame } from './scene';

/** 0 at `from`, 1 at `to`, straight in between. */
export const ramp = (from: number, to: number, v: number) => Math.min(1, Math.max(0, (v - from) / (to - from)));
export const smooth = (from: number, to: number, v: number) => {
  const x = ramp(from, to, v);
  return x * x * (3 - 2 * x);
};

/** Glass that hangs from the top, left to right. The bottom glass is this list reversed. */
const WIDE_TOP = [0, 0, 0, 0.05, 0.12, 0.21, 0.3, 0.38, 0.44, 0.48, 0.5, 0.51];
/** Narrow screens use one diagonal band; its lower edge is the upper edge rotated 180°. */
const NARROW_TOP = [0.5, 0.49, 0.46, 0.42, 0.35, 0.3];
/** Segments reach past the canvas so their rounded ends stay out of sight. */
const BLEED = 90;

export interface ChannelOptions {
  width: number;
  height: number;
  /** 0 = open channel for the text, 1 = glass covers everything. The middle columns go first. */
  close: number;
  /** 0..1 entrance growth. */
  enter?: number;
  /** Mirror left to right (used by the closing section). */
  mirror?: boolean;
}

/**
 * Fills `frame` with the hero composition. For every column i the layout satisfies
 * bottom(i) = top(n - 1 - i), so rotating the canvas 180° gives the same picture.
 */
export function channelProfile(frame: FluteFrame, options: ChannelOptions): void {
  const { width, height, enter = 1, mirror = false } = options;
  const narrow = width < 768;
  const base = narrow ? NARROW_TOP : WIDE_TOP;
  const n = base.length;
  frame.count = n;

  const tops = base.map((value, i) =>
    narrow ? value : value * smooth((i / n) * 0.45, (i / n) * 0.45 + 0.55, enter),
  );

  for (let i = 0; i <= n; i++) frame.edges[i] = (width * i) / n;
  for (let i = 0; i < n; i++) {
    const at = (mirror ? n - 1 - i : i) * 4;
    const top = tops[i];
    const twin = tops[n - 1 - i];
    // Same delay for a column and its twin, so the picture stays symmetric while it moves.
    const delay = 0.2 * (Math.abs(2 * i - n + 1) / (n - 1));
    const close = smooth(delay, 0.8 + delay, options.close);
    if (narrow) {
      const middle = (top + 1 - twin) / 2;
      const half = ((1 - twin - top) / 2) * smooth(0, 1, enter);
      frame.segs[at] = (middle - half) * (1 - close) * height - BLEED * close;
      frame.segs[at + 1] = (middle + half + (1 - middle - half) * close) * height + BLEED * close;
      frame.segs[at + 2] = 0;
      frame.segs[at + 3] = 0;
    } else {
      const gap = 1 - top - twin;
      const share = top + twin > 0 ? top / (top + twin) : 0.5;
      const topEdge = (top + gap * share * close) * height;
      frame.segs[at] = -BLEED;
      frame.segs[at + 1] = topEdge > 1 ? topEdge : -BLEED;
      frame.segs[at + 2] = twin * height > 1 || close > 0 ? height - (twin + gap * (1 - share) * close) * height : height + BLEED;
      frame.segs[at + 3] = height + BLEED;
    }
  }
}

/** Service hero: where the flower stands, as fractions of the canvas. */
export const BLOOM = { wide: { x: 0.75, y: 0.52 }, narrow: { x: 0.5, y: 0.76 }, breakpoint: 1024 };
/** Glass that rises from the floor on the text side. */
const BLOOM_FLOOR = [0, 0, 0.03, 0.08, 0.14, 0.3];
/** Narrow screens: a valley of glass that holds the flower. */
const BLOOM_VALLEY = [0.56, 0.68, 0.82, 0.82, 0.68, 0.56];

export interface BloomOptions {
  width: number;
  height: number;
  /** 0 = on arrival, 1 = the flower has pushed the glass open. */
  open: number;
  enter?: number;
}

/** Full-height glass on one side, with an opening around the flower that grows with it. */
export function bloomProfile(frame: FluteFrame, { width, height, open, enter = 1 }: BloomOptions): void {
  const narrow = width < BLOOM.breakpoint;
  const n = narrow ? BLOOM_VALLEY.length : 12;
  frame.count = n;
  for (let i = 0; i <= n; i++) frame.edges[i] = (width * i) / n;

  for (let i = 0; i < n; i++) {
    const at = i * 4;
    const grow = smooth((i / n) * 0.45, (i / n) * 0.45 + 0.55, enter);
    let top = 0;
    let floor: number;
    if (narrow) {
      floor = (1 - BLOOM_VALLEY[i]) * grow;
    } else if (i < BLOOM_FLOOR.length) {
      floor = BLOOM_FLOOR[i] * grow * (1 - smooth(0, 0.4, open));
    } else {
      const d = ((i + 0.5) / n - BLOOM.wide.x) / 0.27;
      const gap = (0.24 + 0.17 * open) * Math.sqrt(1 - d * d);
      top = Math.max(0, BLOOM.wide.y - gap) * grow;
      floor = Math.max(0, 1 - BLOOM.wide.y - gap) * grow;
    }
    frame.segs[at] = -BLEED;
    frame.segs[at + 1] = top * height > 1 ? top * height : -BLEED;
    frame.segs[at + 2] = floor * height > 1 ? height * (1 - floor) : height + BLEED;
    frame.segs[at + 3] = height + BLEED;
  }
}

/** Half-width of the opening around a picture, in columns. */
const ARCH = 3.72;
/** Half-height of the opening at the axis, as a share of the picture. */
const CLEARANCE = 0.53;

export interface ShutterOptions {
  width: number;
  height: number;
  /** Columns across the whole canvas, and the first one with glass: those before it stay clear for the text. */
  columns: number;
  first: number;
  /** Centre and size of the picture. */
  x: number;
  y: number;
  size: number;
  /** 0 = open around the picture, 1 = glass over all of it. */
  shut: number;
  enter?: number;
}

/** Glass above and below a picture. It opens in an arch around it and closes from the axis outwards. */
export function shutterProfile(frame: FluteFrame, options: ShutterOptions): void {
  const { width, height, columns, first, x, y, size, shut, enter = 1 } = options;
  const col = width / columns;
  frame.count = columns;
  for (let i = 0; i <= columns; i++) frame.edges[i] = col * i;

  for (let i = 0; i < columns; i++) {
    const at = i * 4;
    if (i < first) {
      frame.segs.fill(0, at, at + 4);
      continue;
    }
    const away = Math.abs(((i + 0.5) * col - x) / (ARCH * col));
    const arch = size * CLEARANCE * Math.sqrt(Math.max(0, 1 - away * away));
    const gap = arch * (1 - smooth(0.12 * away, 0.88 + 0.12 * away, shut));
    const top = (y - gap) * enter;
    const foot = (height - y - gap) * enter;
    frame.segs[at] = -BLEED;
    frame.segs[at + 1] = top > 1 ? top : -BLEED;
    frame.segs[at + 2] = foot > 1 ? height - foot : height + BLEED;
    frame.segs[at + 3] = height + BLEED;
  }
}

/** Use as `above` or `below` for a border that counts as fully in view (still scenes). */
export const IN_VIEW = 1e4;
/** Pixels of scroll in which glass lets go of a border that comes into view. */
const RELEASE = 60;
/** Height over which the glow fades out next to a visible border. */
const GLOW_FADE = 140;

export interface BorderOptions {
  height: number;
  /** Pixels of page visible above the canvas. */
  above?: number;
  /** Pixels of page visible below the canvas. */
  below?: number;
  /** Same meaning as in `channelProfile`. */
  mirror?: boolean;
}

/**
 * A canvas that scrolls with the page shows its own top and bottom borders. Glass that
 * reaches such a border pulls back from it in steps, so no column ends in a straight cut.
 * Call it after a profile.
 */
export function releaseBorders(frame: FluteFrame, options: BorderOptions): void {
  const { height, above = 0, below = 0, mirror = false } = options;
  const { count, segs } = frame;
  frame.fade = [Math.min(above, GLOW_FADE), Math.min(below, GLOW_FADE)];
  const visible = (at: number) => Math.min(segs[at + 1], height) - Math.max(segs[at], 0);
  const pull = (room: number, step: number, seen: number) =>
    (BLEED + room * (0.1 + 0.3 * step)) * (1 - Math.exp(-seen / RELEASE)) - BLEED;

  for (let i = 0; i < count; i++) {
    const step = count > 1 ? i / (count - 1) : 0;
    const lift = mirror ? step : 1 - step;
    const first = visible(i * 4) > 0 ? i * 4 : i * 4 + 2;
    const last = visible(i * 4 + 2) > 0 ? i * 4 + 2 : i * 4;
    const roomAbove = visible(first);
    const roomBelow = visible(last);
    if (above > 0 && roomAbove > 0) segs[first] = Math.max(segs[first], pull(roomAbove, 1 - lift, above));
    if (below > 0 && roomBelow > 0) segs[last + 1] = Math.min(segs[last + 1], height - pull(roomBelow, lift, below));
  }
}
