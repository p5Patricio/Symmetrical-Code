import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { createFluteScene, createFrame, type FluteFrame, type FluteScene } from '../../lib/flute/scene';
import './FluteCanvas.css';

export interface FluteTick {
  width: number;
  height: number;
  /** Seconds of light flow; frozen under reduced motion. */
  time: number;
  /** Seconds since the previous frame (0 for still renders). */
  dt: number;
  /** Seconds since the scene first became visible. */
  age: number;
  still: boolean;
}

interface FluteCanvasProps {
  /** Describes the glass for one frame. Must be stable or cheap to swap. */
  driver: (frame: FluteFrame, tick: FluteTick) => void;
  markSrc?: string;
  /** Element whose images the driver can put behind the glass (`frame.pictures`), in document order. */
  pictures?: RefObject<HTMLElement | null>;
  className?: string;
  /** Change it to redraw still scenes (reduced motion). */
  version?: unknown;
}

const STILL_TIME = 7.5;
/** The glass is soft by nature, so a fixed pixel budget is enough on any screen. Pictures need more detail. */
const DETAIL = { glass: { dpr: 1.5, pixels: 2_000_000 }, pictures: { dpr: 2, pixels: 3_000_000 } };
const MIN_QUALITY = 0.55;
/** Seconds per frame that always count as fluid (80 per second), also on faster screens. */
const FLUID = 0.0125;
/** Frames averaged before deciding whether the GPU keeps up. */
const PACE_WINDOW = 24;
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

const prefersStill = () =>
  typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Canvas of fluted glass. Gets ready while it is still far away, draws only while it is
 * on screen and the tab is visible, never hands the GPU more frames than it can finish,
 * lowers its resolution when they run long, and leaves the plain page background when
 * WebGL2 is not available.
 */
export default function FluteCanvas({ driver, markSrc, pictures, className = '', version }: FluteCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const driverRef = useRef(driver);
  const lightRef = useRef(false);
  const redrawRef = useRef<() => void>(() => {});
  const [ready, setReady] = useState(false);
  const { theme } = useTheme();

  useIsoLayoutEffect(() => {
    driverRef.current = driver;
    lightRef.current = theme === 'light';
    // Synchronous on purpose: the theme wave snapshots the page right after this commit.
    redrawRef.current();
  }, [driver, theme, version]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;

    const frame = createFrame();
    const detail = pictures ? DETAIL.pictures : DETAIL.glass;
    let scene: FluteScene | null = null;
    let shown = false;
    let raf = 0;
    let settling = 0;
    let last = 0;
    let time = STILL_TIME;
    let age = 0;
    let visible = false;
    let width = 0;
    let height = 0;
    let quality = 1;
    let settled = '';
    const pace = { sum: 0, frames: 0, best: 1, slow: 0 };
    let still = prefersStill();

    const baseDpr = () =>
      Math.min(window.devicePixelRatio || 1, detail.dpr, Math.sqrt(detail.pixels / Math.max(1, width * height)));

    const paint = (dt: number) => {
      if (!width || !height) return;
      // Runs without WebGL2 too: the driver also moves what the page lays over the glass.
      driverRef.current(frame, { width, height, time, dt, age, still });
      if (scene?.status() !== 'ready') return;

      // Once the logo has formed nothing moves, so the last frame stays valid.
      const resting = frame.mark >= 1 && frame.flat >= 1 && scene.isMarkReady();
      const key = resting ? `${lightRef.current}/${canvas.width}x${canvas.height}` : '';
      if (key && key === settled) return;
      settled = key;
      scene.draw(frame, { time, light: lightRef.current });
      if (shown) return;
      shown = true;
      setReady(true);
    };

    const applySize = () => {
      width = host.clientWidth;
      height = host.clientHeight;
      if (scene && width && height) scene.resize(width, height, baseDpr() * quality);
      settled = '';
      paint(0);
    };

    // Lowers the resolution when frames take clearly longer than this screen allows.
    // Gaps above 90 ms are a throttled or backgrounded tab, not a slow GPU.
    const checkPace = (elapsed: number) => {
      if (elapsed > 0.09) return;
      pace.sum += elapsed;
      if (++pace.frames < PACE_WINDOW) return;
      const mean = pace.sum / pace.frames;
      pace.sum = 0;
      pace.frames = 0;
      pace.best = Math.min(pace.best, mean);
      pace.slow = mean > Math.max(FLUID, pace.best * 1.3) || mean > 0.0185 ? pace.slow + 1 : 0;
      if (pace.slow < 2 || quality <= MIN_QUALITY) return;
      pace.slow = 0;
      quality = Math.max(MIN_QUALITY, quality * 0.82);
      scene?.resize(width, height, baseDpr() * quality);
      settled = '';
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (scene && !scene.hasRoom()) return;
      const elapsed = last ? (now - last) / 1000 : 0.016;
      last = now;
      const dt = Math.min(elapsed, 0.05);
      if (!still) {
        time += dt;
        if (shown || !scene) age += dt;
        checkPace(elapsed);
      }
      paint(still ? 0 : dt);
      // A still scene only needs one frame, as soon as it can be drawn.
      if (still && (shown || !scene || scene.status() === 'failed')) stop();
    };

    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
    };

    const prepare = () => {
      scene ??= createFluteScene(canvas, {
        mark: markSrc,
        pictures: pictures && Array.from(pictures.current?.querySelectorAll('img') ?? []),
      });
    };

    const start = () => {
      prepare();
      applySize();
      if (!raf && !document.hidden) raf = requestAnimationFrame(loop);
    };

    const sync = () => {
      stop();
      if (visible && !document.hidden) start();
    };

    const onMotionChange = () => {
      still = prefersStill();
      sync();
    };

    const onLost = (event: Event) => {
      event.preventDefault();
      stop();
      scene = null;
      shown = false;
      settled = '';
      setReady(false);
    };

    redrawRef.current = () => {
      if (visible) paint(0);
    };

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[entries.length - 1].isIntersecting;
        sync();
      },
      { rootMargin: '4% 0px' },
    );
    io.observe(host);
    const near = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        near.disconnect();
        prepare();
        // Browsers that cannot compile in the background stop here, far from the section, and not on arrival.
        settling = window.setTimeout(() => scene?.status(), 200);
      },
      { rootMargin: '150% 0px' },
    );
    near.observe(host);
    const ro = new ResizeObserver(applySize);
    ro.observe(host);
    const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    motion?.addEventListener?.('change', onMotionChange);
    document.addEventListener('visibilitychange', sync);
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', sync);

    return () => {
      stop();
      clearTimeout(settling);
      io.disconnect();
      near.disconnect();
      ro.disconnect();
      motion?.removeEventListener?.('change', onMotionChange);
      document.removeEventListener('visibilitychange', sync);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', sync);
      redrawRef.current = () => {};
      scene?.dispose();
      scene = null;
    };
  }, [markSrc, pictures]);

  return (
    <div className={`flute ${className}`} data-ready={ready} aria-hidden="true">
      <canvas ref={canvasRef} className="flute__canvas" />
    </div>
  );
}
