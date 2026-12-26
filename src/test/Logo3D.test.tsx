import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Logo3D from '../components/ui/Logo3D';

const createLogoScene = vi.fn();

vi.mock('../lib/logo3d/scene', () => ({
  BASE_ROTATION: { x: 0, y: 0 },
  createLogoScene: (...args: unknown[]) => createLogoScene(...args),
}));

const originalGetContext = HTMLCanvasElement.prototype.getContext;
const originalMatchMedia = window.matchMedia;

/** Simulates a desktop with a mouse (or a touch device when `finePointer` is false). */
const mockPointer = (finePointer: boolean) => {
  window.matchMedia = vi.fn((query: string) => ({
    matches: query.includes('pointer: fine') ? finePointer : false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
};

const mockWebGL = (available: boolean) => {
  HTMLCanvasElement.prototype.getContext = vi.fn((type: string) =>
    type.startsWith('webgl') && available ? ({} as RenderingContext) : null,
  ) as unknown as typeof HTMLCanvasElement.prototype.getContext;
};

describe('Logo3D', () => {
  beforeEach(() => {
    mockPointer(true);
    // Run idle work immediately so the test does not wait for the real idle period.
    window.requestIdleCallback = ((fn: IdleRequestCallback) => {
      fn({ didTimeout: false, timeRemaining: () => 50 });
      return 1;
    }) as typeof window.requestIdleCallback;
    window.cancelIdleCallback = vi.fn();
    // On screen by default; the shared mock never reports anything.
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        callback: (entries: Array<{ isIntersecting: boolean }>) => void;
        constructor(callback: (entries: Array<{ isIntersecting: boolean }>) => void) {
          this.callback = callback;
        }
        observe() {
          this.callback([{ isIntersecting: true }]);
        }
        disconnect() {}
      },
    );
  });

  afterEach(() => {
    HTMLCanvasElement.prototype.getContext = originalGetContext;
    window.matchMedia = originalMatchMedia;
    createLogoScene.mockReset();
    vi.unstubAllGlobals();
  });

  it('shows the static 3D render and keeps it when WebGL is unavailable', () => {
    mockWebGL(false);
    render(<Logo3D alt="Symmetrical Code" />);

    const logo = screen.getByRole('img', { name: 'Symmetrical Code' });
    const fallback = logo.querySelector('img');
    expect(fallback).toHaveAttribute('src', '/logo-mark-3d.webp');
    expect(fallback).toHaveStyle({ opacity: '1' });
    expect(createLogoScene).not.toHaveBeenCalled();
  });

  it('never loads three.js on touch devices', () => {
    mockPointer(false);
    mockWebGL(true);
    render(<Logo3D alt="Symmetrical Code" />);

    expect(createLogoScene).not.toHaveBeenCalled();
    expect(screen.getByRole('img', { name: 'Symmetrical Code' }).querySelector('img')).toHaveStyle({
      opacity: '1',
    });
  });

  it('swaps to the live canvas once the scene is ready and disposes it on unmount', async () => {
    mockWebGL(true);
    const scene = {
      model: { rotation: { set: vi.fn() } },
      render: vi.fn(),
      setSize: vi.fn(),
      dispose: vi.fn(),
    };
    createLogoScene.mockResolvedValue(scene);

    const { container, unmount } = render(<Logo3D alt="Symmetrical Code" />);
    expect(createLogoScene).not.toHaveBeenCalled(); // nothing loads until the mouse moves

    window.dispatchEvent(Object.assign(new Event('pointermove'), { pointerType: 'mouse' }));

    await waitFor(() => expect(container.querySelector('canvas')).toHaveStyle({ opacity: '1' }), { timeout: 3000 });
    expect(scene.render).toHaveBeenCalled();
    expect(container.querySelector('img')).toHaveStyle({ opacity: '0' });

    unmount();
    expect(scene.dispose).toHaveBeenCalledTimes(1);
  });

  it('does not build or draw the live model while it is far from the screen', async () => {
    mockWebGL(true);
    const renderScene = vi.fn();
    createLogoScene.mockResolvedValue({
      model: { rotation: { set: vi.fn() } },
      render: renderScene,
      setSize: vi.fn(),
      dispose: vi.fn(),
    });
    let report: (near: boolean) => void = () => {};
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: (entries: Array<{ isIntersecting: boolean }>) => void) {
          report = (isIntersecting) => callback([{ isIntersecting }]);
        }
        observe() {}
        disconnect() {}
      },
    );
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
    vi.stubGlobal('requestAnimationFrame', (fn: FrameRequestCallback) => setTimeout(() => fn(0), 0));
    const move = () => {
      const event = new Event('pointermove');
      Object.assign(event, { pointerType: 'mouse', clientX: 300, clientY: 200 });
      window.dispatchEvent(event);
    };

    render(<Logo3D alt="Symmetrical Code" />);
    report(false);
    move();
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(createLogoScene).not.toHaveBeenCalled();

    report(true);
    move();
    await waitFor(() => expect(renderScene).toHaveBeenCalledTimes(1), { timeout: 3000 });

    report(false);
    move();
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(renderScene).toHaveBeenCalledTimes(1);
  });
});
