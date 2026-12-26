import { useEffect, useRef } from 'react';

interface ProximityTextProps {
  text: string;
  /** Reach of the pointer in pixels. */
  radius?: number;
  className?: string;
}

const REST = { wght: 400, wdth: 100 };
const NEAR = { wght: 720, wdth: 125 };

/**
 * Letters widen and gain weight as the mouse gets close.
 * Reduced version of React Bits' "Variable Proximity" (© 2026 David Haz, MIT + Commons
 * Clause, https://reactbits.dev), driven by Mona Sans' weight and width axes.
 */
export default function ProximityText({ text, radius = 190, className = '' }: ProximityTextProps) {
  const rootRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof window.matchMedia !== 'function') return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const letters = Array.from(root.querySelectorAll<HTMLElement>('[data-letter]'));
    const levels = letters.map(() => 0);
    const pointer = { x: -1e4, y: -1e4 };
    let raf = 0;

    const tick = () => {
      const box = root.getBoundingClientRect();
      const close =
        pointer.y > box.top - radius && pointer.y < box.bottom + radius && box.bottom > 0 && box.top < innerHeight;
      const rects = close ? letters.map((letter) => letter.getBoundingClientRect()) : [];
      let moving = false;
      letters.forEach((letter, i) => {
        let goal = 0;
        if (close) {
          const r = rects[i];
          const distance = Math.hypot(pointer.x - (r.left + r.width / 2), pointer.y - (r.top + r.height / 2));
          goal = Math.max(0, 1 - distance / radius) ** 1.4;
        }
        const next = levels[i] + (goal - levels[i]) * 0.16;
        if (Math.abs(goal - next) > 0.003) moving = true;
        if (Math.abs(next - levels[i]) < 0.0005) return;
        levels[i] = next;
        letter.style.fontVariationSettings = `'wght' ${(REST.wght + (NEAR.wght - REST.wght) * next).toFixed(0)}, 'wdth' ${(REST.wdth + (NEAR.wdth - REST.wdth) * next).toFixed(1)}`;
      });
      raf = moving ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onMove = (event: PointerEvent) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      wake();
    };
    const onLeave = () => {
      pointer.x = -1e4;
      pointer.y = -1e4;
      wake();
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, [text, radius]);

  return (
    <span ref={rootRef} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.split(' ').map((word, w) => (
          <span key={w}>
            {w > 0 && ' '}
            <span style={{ display: 'inline-block', whiteSpace: 'nowrap' }}>
              {Array.from(word).map((letter, i) => (
                <span key={i} data-letter style={{ display: 'inline-block' }}>
                  {letter}
                </span>
              ))}
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}
