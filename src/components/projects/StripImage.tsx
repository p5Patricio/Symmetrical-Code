import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { srcSetOf } from '../../lib/projectImage';

const STRIPS = 6;

interface StripImageProps {
  src: string;
  alt: string;
  sizes: string;
  eager?: boolean;
}

/**
 * A picture that closes like the hero's columns when it first scrolls into view.
 * It is a plain, visible image on the server, without IntersectionObserver and under
 * reduced motion.
 */
export default function StripImage({ src, alt, sizes, eager = false }: StripImageProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'plain' | 'waiting' | 'in'>('plain');

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    // Pictures already on screen stay as they are.
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        setState(visible ? 'in' : 'waiting');
        if (visible) io.disconnect();
      },
      { threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const image = (label: string) => (
    <img
      src={src}
      srcSet={srcSetOf(src)}
      sizes={sizes}
      alt={label}
      width={1600}
      height={900}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
    />
  );

  return (
    <div ref={ref} className="strips" data-state={state}>
      {state === 'plain' ? (
        image(alt)
      ) : (
        <div role="img" aria-label={alt} className="strips__row">
          {Array.from({ length: STRIPS }, (_, i) => (
            <div key={i} className="strips__strip" style={{ '--i': i, '--dir': i % 2 ? 1 : -1 } as CSSProperties}>
              {image('')}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
