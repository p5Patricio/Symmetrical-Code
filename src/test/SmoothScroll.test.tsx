import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, act } from '@testing-library/react';

const lenisMocks = vi.hoisted(() => ({
  ctor: vi.fn(),
  destroy: vi.fn(),
  stop: vi.fn(),
  start: vi.fn(),
  scrollTo: vi.fn(),
}));

vi.mock('lenis', () => ({
  default: class LenisMock {
    destroy = lenisMocks.destroy;
    stop = lenisMocks.stop;
    start = lenisMocks.start;
    scrollTo = lenisMocks.scrollTo;
    constructor(options: unknown) {
      lenisMocks.ctor(options);
    }
  },
}));

vi.mock('lenis/dist/lenis.css', () => ({}));

import SmoothScroll, { getLenis } from '../components/layout/SmoothScroll';

type ChangeListener = () => void;

function mockReducedMotion(initial: boolean) {
  const state = { matches: initial, listeners: [] as ChangeListener[] };
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    get matches() {
      return query.includes('prefers-reduced-motion') ? state.matches : false;
    },
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: (_: string, cb: ChangeListener) => state.listeners.push(cb),
    removeEventListener: (_: string, cb: ChangeListener) => {
      state.listeners = state.listeners.filter(l => l !== cb);
    },
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
  return {
    set(value: boolean) {
      state.matches = value;
      state.listeners.forEach(l => l());
    },
  };
}

describe('SmoothScroll', () => {
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    Object.values(lenisMocks).forEach(m => m.mockClear());
    document.body.style.overflow = '';
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  it('creates a Lenis instance with smooth wheel and native touch when motion is allowed', () => {
    mockReducedMotion(false);
    render(<SmoothScroll />);

    expect(lenisMocks.ctor).toHaveBeenCalledTimes(1);
    expect(lenisMocks.ctor).toHaveBeenCalledWith(
      expect.objectContaining({ autoRaf: true, smoothWheel: true, syncTouch: false }),
    );
    expect(getLenis()).not.toBeNull();
  });

  it('does not create Lenis when the user prefers reduced motion', () => {
    mockReducedMotion(true);
    render(<SmoothScroll />);

    expect(lenisMocks.ctor).not.toHaveBeenCalled();
    expect(getLenis()).toBeNull();
  });

  it('destroys Lenis on unmount', () => {
    mockReducedMotion(false);
    const { unmount } = render(<SmoothScroll />);

    unmount();

    expect(lenisMocks.destroy).toHaveBeenCalledTimes(1);
    expect(getLenis()).toBeNull();
  });

  it('tears down and recreates Lenis when the reduced-motion preference changes', () => {
    const media = mockReducedMotion(false);
    render(<SmoothScroll />);

    act(() => media.set(true));
    expect(lenisMocks.destroy).toHaveBeenCalledTimes(1);
    expect(getLenis()).toBeNull();

    act(() => media.set(false));
    expect(lenisMocks.ctor).toHaveBeenCalledTimes(2);
  });

  it('pauses while the body scroll is locked and resumes afterwards', async () => {
    mockReducedMotion(false);
    render(<SmoothScroll />);
    lenisMocks.stop.mockClear();
    lenisMocks.start.mockClear();

    document.body.style.overflow = 'hidden';
    await act(async () => {});
    expect(lenisMocks.stop).toHaveBeenCalled();

    document.body.style.overflow = '';
    await act(async () => {});
    expect(lenisMocks.start).toHaveBeenCalled();
  });

  it('works when matchMedia is unavailable', () => {
    // Simulate an environment without matchMedia.
    window.matchMedia = undefined as unknown as typeof window.matchMedia;
    const { unmount } = render(<SmoothScroll />);

    expect(lenisMocks.ctor).toHaveBeenCalledTimes(1);
    unmount();
  });
});
