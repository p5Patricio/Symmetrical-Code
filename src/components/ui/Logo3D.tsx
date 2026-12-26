import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { LogoScene } from '../../lib/logo3d/scene';
import { LOGO_3D_IMAGE } from '../../lib/logo3d/assets';

const MAX_TILT = 0.32; // radians
const DAMPING = 0.08;
const EPSILON = 0.0004;
const SCROLL_REST = 500; // ms

interface Logo3DProps {
  alt: string;
  className?: string;
  style?: CSSProperties;
  onClick?: () => void;
}

const supportsWebGL = () => {
  try {
    const probe = document.createElement('canvas');
    return Boolean(probe.getContext('webgl2') ?? probe.getContext('webgl'));
  } catch {
    return false;
  }
};

const matches = (query: string) =>
  typeof window.matchMedia === 'function' && window.matchMedia(query).matches;

/**
 * The live model only adds value with a mouse (it tilts toward the pointer) and when
 * motion is allowed. Touch devices, reduced motion and low-memory devices keep the
 * static render and never download three.js.
 */
const shouldLoadLiveModel = () => {
  if (!matches('(hover: hover) and (pointer: fine)')) return false;
  if (matches('(prefers-reduced-motion: reduce)')) return false;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  return memory === undefined || memory >= 4;
};

/**
 * Waits for the first real mouse movement, then for an idle moment. The live model only
 * matters once the visitor moves the mouse (the static render looks identical until then),
 * so three.js is never downloaded or built during page load.
 */
const onFirstMouseMoveWhenIdle = (fn: () => void) => {
  let idleId = 0;
  let timeoutId = 0;
  let lastScroll = performance.now(); // it just came into view, most likely by scrolling
  const onScroll = () => {
    lastScroll = performance.now();
  };
  const schedule = () => {
    // Building the model blocks for a moment, so wait until the page is not scrolling.
    if (performance.now() - lastScroll < SCROLL_REST) {
      timeoutId = window.setTimeout(schedule, SCROLL_REST);
      return;
    }
    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(fn, { timeout: 1000 });
    } else {
      timeoutId = window.setTimeout(fn, 200);
    }
  };
  const onMove = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    window.removeEventListener('pointermove', onMove);
    schedule();
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  return () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('scroll', onScroll);
    if (idleId) window.cancelIdleCallback(idleId);
    if (timeoutId) window.clearTimeout(timeoutId);
  };
};

/** Reports whether the element is on screen or about to be. Always near without the API. */
const watchNear = (element: Element, onChange: (near: boolean) => void) => {
  if (typeof IntersectionObserver === 'undefined') {
    onChange(true);
    return () => {};
  }
  const observer = new IntersectionObserver(
    (entries) => onChange(entries[entries.length - 1].isIntersecting),
    { rootMargin: '400px 0px' },
  );
  observer.observe(element);
  return () => observer.disconnect();
};

/**
 * Live 3D brand mark. Renders the static image on the server and on devices without
 * WebGL, on touch devices and under reduced motion; with a mouse it lazy-loads three.js
 * on the first mouse movement and swaps in a canvas that tilts toward
 * the mouse. It is built only once it is near the screen, and frames are only drawn there
 * while the tilt is settling — there is no idle loop.
 */
export default function Logo3D({ alt, className = '', style, onClick }: Logo3DProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas || !shouldLoadLiveModel() || !supportsWebGL()) return;

    let disposed = false;
    let logo: LogoScene | null = null;
    let base = { x: 0, y: 0 };
    let frame = 0;
    let near = false;
    let cancelIdle = () => {};
    let requested = false;
    const target = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };
    const cleanups: Array<() => void> = [];

    const draw = () => {
      if (!logo) return;
      logo.model.rotation.set(base.x + current.x, base.y + current.y, 0);
      logo.render();
    };

    const tick = () => {
      current.x += (target.x - current.x) * DAMPING;
      current.y += (target.y - current.y) * DAMPING;
      draw();
      const settling =
        Math.abs(target.x - current.x) > EPSILON || Math.abs(target.y - current.y) > EPSILON;
      frame = settling ? requestAnimationFrame(tick) : 0;
    };

    const kick = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!near || event.pointerType !== 'mouse') return;
      const rect = wrap.getBoundingClientRect();
      const nx = (event.clientX - (rect.left + rect.width / 2)) / (window.innerWidth / 2);
      const ny = (event.clientY - (rect.top + rect.height / 2)) / (window.innerHeight / 2);
      target.y = Math.max(-1, Math.min(1, nx)) * MAX_TILT;
      target.x = Math.max(-1, Math.min(1, ny)) * MAX_TILT * 0.75;
      kick();
    };

    const onPointerLeave = () => {
      target.x = 0;
      target.y = 0;
      kick();
    };

    const load = () => {
        import('../../lib/logo3d/scene')
        .then(async ({ createLogoScene, BASE_ROTATION }) => {
          if (disposed) return;
          base = BASE_ROTATION;
          const scene = await createLogoScene({
            canvas,
            size: wrap.clientWidth,
            pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
          });
          if (disposed) {
            scene.dispose();
            return;
          }
          logo = scene;
          draw();
          setReady(true);

          const resize = new ResizeObserver(() => {
            if (!logo || wrap.clientWidth === 0) return;
            logo.setSize(wrap.clientWidth);
            draw();
          });
          resize.observe(wrap);
          cleanups.push(() => resize.disconnect());

          window.addEventListener('pointermove', onPointerMove, { passive: true });
          document.documentElement.addEventListener('pointerleave', onPointerLeave);
          cleanups.push(() => {
            window.removeEventListener('pointermove', onPointerMove);
            document.documentElement.removeEventListener('pointerleave', onPointerLeave);
          });
        })
        .catch(() => {
          // Keep the static image if three.js or WebGL fails.
        });
    };

    const stopWatching = watchNear(wrap, (value) => {
      near = value;
      if (!near || requested) return;
      requested = true;
      cancelIdle = onFirstMouseMoveWhenIdle(load);
    });

    return () => {
      disposed = true;
      stopWatching();
      cancelIdle();
      if (frame) cancelAnimationFrame(frame);
      cleanups.forEach((fn) => fn());
      logo?.dispose();
      logo = null;
    };
  }, []);

  return (
    <div
      ref={wrapRef}
      role="img"
      aria-label={alt}
      className={`relative ${className}`}
      style={style}
      onClick={onClick}
    >
      <img
        src={LOGO_3D_IMAGE}
        alt=""
        aria-hidden="true"
        width={512}
        height={512}
        className="absolute inset-0 h-full w-full object-contain transition-opacity duration-500"
        style={{ opacity: ready ? 0 : 1 }}
      />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 h-full w-full transition-opacity duration-500"
        style={{ opacity: ready ? 1 : 0 }}
      />
    </div>
  );
}
