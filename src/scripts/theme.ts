import { prefersStill } from './media';

export type Theme = 'dark' | 'light';

const STORAGE_KEY = 'sc-theme';
const WAVE_DURATION_MS = 700;
const WAVE_EASING = 'cubic-bezier(0.4, 0, 0.2, 1)';
/** Sent to `document` right after the theme changes, before the browser paints. */
export const THEME_EVENT = 'themechange';

/** The inline script of the page head already put the stored theme on <html>. */
export const currentTheme = (): Theme =>
  document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';

export function setTheme(theme: Theme): void {
  const root = document.documentElement;
  root.classList.remove(theme === 'light' ? 'dark' : 'light');
  root.classList.add(theme);
  root.setAttribute('data-theme', theme);
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Storage unavailable: the theme still changes for this page.
  }
  document.dispatchEvent(new CustomEvent(THEME_EVENT));
}

/** Changes the theme as a wave that starts at `origin`, or at once without support or motion. */
export function toggleTheme(origin: Element): void {
  const next: Theme = currentTheme() === 'dark' ? 'light' : 'dark';
  if (typeof document.startViewTransition !== 'function' || prefersStill()) {
    setTheme(next);
    return;
  }

  // Synchronous: the browser takes the "after" picture when this callback returns.
  const transition = document.startViewTransition(() => setTheme(next));
  const rect = origin.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

  transition.ready
    .then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: WAVE_DURATION_MS, easing: WAVE_EASING, pseudoElement: '::view-transition-new(root)' },
      );
    })
    .catch(() => {
      // Transition skipped: the theme is already applied, nothing to animate.
    });
}

/** Back can show a page exactly as it was left, so it takes the theme chosen since then. */
export function keepThemeOnReturn(): void {
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    try {
      const stored: Theme = localStorage.getItem(STORAGE_KEY) === 'light' ? 'light' : 'dark';
      if (stored !== currentTheme()) setTheme(stored);
    } catch {
      // Storage unavailable: the page keeps the theme it had.
    }
  });
}
