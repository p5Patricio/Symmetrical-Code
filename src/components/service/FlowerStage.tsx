import { useEffect, useRef, useState } from 'react';
import type { FlowerStage as Stage } from '../../lib/flora/stage';
import { poseAt, shouldLoadLiveFlower } from '../../lib/flora/pose';
import type { Flower } from '../../data/flowers';

interface FlowerStageProps {
  flower: Flower;
  alt: string;
  /** 0..1 while the hero is pinned. Must be stable. */
  progress: () => number;
}

/** Share of the remaining distance covered per frame at 60 fps. */
const EASE = 0.14;

/**
 * The service's flower, in front of the glass. Large screens with motion allowed load
 * three.js and the model once the page is idle, and render only while the scroll moves
 * the flower. Everywhere else it is a static Cycles render.
 */
export default function FlowerStage({ flower, alt, progress }: FlowerStageProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas || !shouldLoadLiveFlower()) return;

    let stage: Stage | null = null;
    let disposed = false;
    let raf = 0;
    let current = progress();
    let last = 0;

    const draw = () => {
      stage?.update(poseAt(current));
      stage?.render();
    };

    const tick = (now: number) => {
      const target = progress();
      const dt = last ? Math.min(now - last, 50) : 16;
      last = now;
      current += (target - current) * (1 - (1 - EASE) ** (dt / 16.7));
      if (Math.abs(target - current) < 0.0005) current = target;
      draw();
      raf = current === target ? 0 : requestAnimationFrame(tick);
      if (!raf) last = 0;
    };
    const kick = () => {
      if (stage && !raf && progress() !== current) raf = requestAnimationFrame(tick);
    };

    const resize = () => {
      if (!stage || !host.clientWidth) return;
      stage.setSize(host.clientWidth, host.clientHeight);
      draw();
    };
    const observer = new ResizeObserver(resize);

    const load = async () => {
      try {
        const { createFlowerStage } = await import('../../lib/flora/stage');
        if (disposed) return;
        const created = await createFlowerStage({
          canvas,
          url: flower.model,
          width: host.clientWidth,
          height: host.clientHeight,
          pixelRatio: Math.min(window.devicePixelRatio || 1, 1.5),
          sheenColor: flower.sheen,
          look: 'toon',
        });
        if (disposed) {
          created.dispose();
          return;
        }
        stage = created;
        current = progress();
        draw();
        setLive(true);
        observer.observe(host);
        window.addEventListener('scroll', kick, { passive: true });
      } catch {
        // Keep the static render if three.js, WebGL or the model fails.
      }
    };

    const hasIdle = typeof window.requestIdleCallback === 'function';
    const idle = hasIdle ? window.requestIdleCallback(load, { timeout: 1500 }) : window.setTimeout(load, 300);

    return () => {
      disposed = true;
      if (hasIdle) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener('scroll', kick);
      stage?.dispose();
      setLive(false);
    };
  }, [flower.model, flower.sheen, progress]);

  return (
    <div ref={hostRef} className="flower-stage" data-live={live}>
      <img
        className="flower-stage__still"
        src={`${flower.still}.webp`}
        srcSet={`${flower.still}-640w.webp 640w, ${flower.still}.webp 900w`}
        sizes="(min-width: 1024px) 46vw, 78vw"
        alt={alt}
        width={900}
        height={900}
        decoding="async"
      />
      <canvas ref={canvasRef} aria-hidden="true" className="flower-stage__canvas" />
    </div>
  );
}
