/** Whether a media query matches now. False where the browser cannot tell. */
export const matches = (query: string): boolean =>
  typeof window.matchMedia === 'function' && window.matchMedia(query).matches;

export const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
export const prefersStill = () => matches(REDUCED_MOTION);

/** Runs `onChange` whenever the query starts or stops matching. Returns how to stop listening. */
export function watchMedia(query: string, onChange: () => void): () => void {
  const list = window.matchMedia?.(query);
  list?.addEventListener?.('change', onChange);
  return () => list?.removeEventListener?.('change', onChange);
}

export const scrollBehavior = (): ScrollBehavior => (prefersStill() ? 'instant' : 'smooth');
