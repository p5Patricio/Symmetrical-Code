import Logo3D from '../components/ui/Logo3D.astro';
import { startLogo3D } from '../scripts/logo3d';
import { answerMedia, render } from './render';

const createLogoScene = vi.fn();
vi.mock('../lib/logo3d/scene', () => ({
  BASE_ROTATION: { x: 0, y: 0 },
  createLogoScene: (...args: unknown[]) => createLogoScene(...args),
}));

const originalGetContext = HTMLCanvasElement.prototype.getContext;
const mockWebGL = (available: boolean) => {
  HTMLCanvasElement.prototype.getContext = vi.fn((type: string) =>
    type.startsWith('webgl') && available ? ({} as RenderingContext) : null,
  ) as unknown as typeof HTMLCanvasElement.prototype.getContext;
};
const newScene = () => ({
  model: { rotation: { set: vi.fn() } },
  render: vi.fn(),
  setSize: vi.fn(),
  dispose: vi.fn(),
});
const pause = () => new Promise((resolve) => setTimeout(resolve, 30));
const moveMouse = () =>
  window.dispatchEvent(
    Object.assign(new Event('pointermove'), { pointerType: 'mouse', clientX: 300, clientY: 200 }),
  );

describe('Logo3D', () => {
  let report: (near: boolean) => void = () => {};
  let stop = () => {};
  const start = async () => {
    const page = await render(Logo3D, { alt: 'Symmetrical Code', size: 96 });
    const logo = page.querySelector<HTMLElement>('.logo3d')!;
    stop = startLogo3D(logo);
    return logo;
  };

  beforeEach(() => {
    answerMedia((query) => query.includes('pointer: fine'));
    mockWebGL(true);
    // Run idle work immediately so the test does not wait for the real idle period.
    window.requestIdleCallback = ((fn: IdleRequestCallback) => {
      fn({ didTimeout: false, timeRemaining: () => 50 });
      return 1;
    }) as typeof window.requestIdleCallback;
    window.cancelIdleCallback = vi.fn();
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
          report = (isIntersecting) => callback([{ isIntersecting }]);
        }
        observe() {}
        disconnect() {}
      },
    );
    vi.stubGlobal('requestAnimationFrame', (fn: FrameRequestCallback) => setTimeout(() => fn(0), 0));
  });
  afterEach(() => {
    stop();
    HTMLCanvasElement.prototype.getContext = originalGetContext;
    createLogoScene.mockReset();
    vi.unstubAllGlobals();
  });

  it('keeps the static render without WebGL and on touch devices', async () => {
    mockWebGL(false);
    const logo = await start();
    expect(logo.querySelector('img')).toHaveAttribute('src', '/logo-mark-3d.webp');
    report(true);
    moveMouse();
    mockWebGL(true);
    answerMedia(() => false);
    await start();
    report(true);
    moveMouse();
    await pause();
    expect(createLogoScene).not.toHaveBeenCalled();
    expect(logo.dataset.ready).toBeUndefined();
  });

  it('swaps to the live canvas once the mouse moves, and frees it when it stops', async () => {
    const scene = newScene();
    createLogoScene.mockResolvedValue(scene);
    const logo = await start();
    report(true);
    await pause();
    expect(createLogoScene).not.toHaveBeenCalled();
    moveMouse();
    await vi.waitFor(() => expect(logo.dataset.ready).toBe('true'), { timeout: 3000 });
    expect(scene.render).toHaveBeenCalled();
    stop();
    expect(scene.dispose).toHaveBeenCalledTimes(1);
  });

  it('does not build or draw the live model while it is far from the screen', async () => {
    const scene = newScene();
    createLogoScene.mockResolvedValue(scene);
    await start();
    report(false);
    moveMouse();
    await pause();
    expect(createLogoScene).not.toHaveBeenCalled();

    report(true);
    moveMouse();
    await vi.waitFor(() => expect(scene.render).toHaveBeenCalledTimes(1), { timeout: 3000 });

    report(false);
    moveMouse();
    await pause();
    expect(scene.render).toHaveBeenCalledTimes(1);
  });
});
