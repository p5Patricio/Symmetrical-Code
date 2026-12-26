import { useEffect } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

let activeLenis: Lenis | null = null;

/**
 * Returns the running Lenis instance, or null when smooth scrolling is off
 * (reduced motion, server render, before mount).
 */
// eslint-disable-next-line react-refresh/only-export-components
export function getLenis(): Lenis | null {
  return activeLenis;
}

/**
 * Site-wide inertial scrolling: wheel scrolling eases to a stop instead of
 * halting abruptly. Touch keeps the native (already inertial) behaviour.
 *
 * - Disabled while `prefers-reduced-motion: reduce` matches, and reacts to
 *   changes of that preference.
 * - Pauses itself whenever something locks the page by setting
 *   `body.style.overflow = 'hidden'` (menus, gallery, modals), so those
 *   overlays keep their own native scrolling.
 * - Nested scrollable areas scroll natively (`allowNestedScroll` plus
 *   `data-lenis-prevent` on the known containers).
 */
export default function SmoothScroll() {
  useEffect(() => {
    const mql =
      typeof window.matchMedia === 'function' ? window.matchMedia(REDUCED_MOTION_QUERY) : null;

    let lenis: Lenis | null = null;
    let bodyObserver: MutationObserver | null = null;

    const syncWithBodyLock = () => {
      if (!lenis) return;
      if (document.body.style.overflow === 'hidden') lenis.stop();
      else lenis.start();
    };

    const enable = () => {
      if (lenis) return;
      lenis = new Lenis({
        autoRaf: true,
        lerp: 0.09,
        smoothWheel: true,
        syncTouch: false,
        allowNestedScroll: true,
        stopInertiaOnNavigate: true,
      });
      activeLenis = lenis;
      if (typeof MutationObserver !== 'undefined') {
        bodyObserver = new MutationObserver(syncWithBodyLock);
        bodyObserver.observe(document.body, { attributes: true, attributeFilter: ['style'] });
      }
      syncWithBodyLock();
    };

    const disable = () => {
      bodyObserver?.disconnect();
      bodyObserver = null;
      if (lenis) {
        lenis.destroy();
        if (activeLenis === lenis) activeLenis = null;
        lenis = null;
      }
    };

    const update = () => {
      if (mql?.matches) disable();
      else enable();
    };

    update();
    mql?.addEventListener?.('change', update);

    return () => {
      mql?.removeEventListener?.('change', update);
      disable();
    };
  }, []);

  return null;
}
