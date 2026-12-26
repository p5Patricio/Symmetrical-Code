import Lenis from 'lenis';
import { REDUCED_MOTION, prefersStill, watchMedia } from './media';

let activeLenis: Lenis | null = null;

/** The running Lenis instance, or null when smooth scrolling is off (reduced motion). */
export const getLenis = (): Lenis | null => activeLenis;

/**
 * Site-wide inertial scrolling: wheel scrolling eases to a stop instead of halting
 * abruptly. Touch keeps the native (already inertial) behaviour.
 *
 * - Off while `prefers-reduced-motion: reduce` matches, and follows changes of it.
 * - Pauses whenever something locks the page with `body.style.overflow = 'hidden'`
 *   (menu, project viewer), so those overlays keep their own native scrolling.
 * - Nested scrollable areas scroll natively.
 */
export function startSmoothScroll(): () => void {
  let bodyObserver: MutationObserver | null = null;

  const syncWithBodyLock = () => {
    if (document.body.style.overflow === 'hidden') activeLenis?.stop();
    else activeLenis?.start();
  };

  const disable = () => {
    bodyObserver?.disconnect();
    bodyObserver = null;
    activeLenis?.destroy();
    activeLenis = null;
  };

  const update = () => {
    if (prefersStill()) return disable();
    if (activeLenis) return;
    activeLenis = new Lenis({
      autoRaf: true,
      lerp: 0.09,
      smoothWheel: true,
      syncTouch: false,
      allowNestedScroll: true,
      stopInertiaOnNavigate: true,
    });
    bodyObserver = new MutationObserver(syncWithBodyLock);
    bodyObserver.observe(document.body, { attributes: true, attributeFilter: ['style'] });
    syncWithBodyLock();
  };

  update();
  const unwatch = watchMedia(REDUCED_MOTION, update);
  return () => {
    unwatch();
    disable();
  };
}
