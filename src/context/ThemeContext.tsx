import React, { createContext, useContext, useEffect, useLayoutEffect, useState } from 'react';
import { flushSync } from 'react-dom';

type Theme = 'dark' | 'light';

/** Viewport coordinates (px) where the theme "wave" starts. */
export interface ThemeOrigin {
  x: number;
  y: number;
}

interface ThemeContextType {
  theme: Theme;
  /** Pass the toggle element (or a point) to animate the change as a wave from there. */
  toggleTheme: (origin?: ThemeOrigin | Element) => void;
  setTheme: (theme: Theme) => void;
}

const STORAGE_KEY = 'sc-theme';
const WAVE_DURATION_MS = 700;
const WAVE_EASING = 'cubic-bezier(0.4, 0, 0.2, 1)';

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const applyThemeToDocument = (theme: Theme) => {
  const root = document.documentElement;
  const other: Theme = theme === 'light' ? 'dark' : 'light';
  root.classList.remove(other);
  root.classList.add(theme);
  root.setAttribute('data-theme', theme);
};

/** useLayoutEffect on the client (runs before paint), useEffect on the server (no warning). */
const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const readStoredTheme = (): Theme => {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
};

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const resolveOrigin = (origin: ThemeOrigin | Element): ThemeOrigin => {
  if (!(origin instanceof Element)) return origin;
  const rect = origin.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
};

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Always start as the prerendered HTML does ('dark') so hydration matches, then
  // switch to the stored theme before the first paint. index.html already put the
  // right class on <html>, so there is no flash either way.
  const [theme, setThemeState] = useState<Theme>('dark');

  useIsomorphicLayoutEffect(() => {
    const stored = readStoredTheme();
    if (stored !== 'dark') setThemeState(stored);
  }, []);

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, newTheme);
    }
  };

  const toggleTheme = (origin?: ThemeOrigin | Element) => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';

    if (
      !origin ||
      typeof document === 'undefined' ||
      typeof document.startViewTransition !== 'function' ||
      prefersReducedMotion()
    ) {
      setTheme(next);
      return;
    }

    const transition = document.startViewTransition(() => {
      // Commit the new theme synchronously so the browser snapshots it as the "new" state.
      flushSync(() => setTheme(next));
      applyThemeToDocument(next);
    });

    const { x, y } = resolveOrigin(origin);
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );

    transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`],
          },
          {
            duration: WAVE_DURATION_MS,
            easing: WAVE_EASING,
            pseudoElement: '::view-transition-new(root)',
          },
        );
      })
      .catch(() => {
        // Transition skipped or aborted: the theme is already applied, nothing to animate.
      });
  };

  useIsomorphicLayoutEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    return {
      theme: 'dark',
      toggleTheme: () => {},
      setTheme: () => {},
    };
  }
  return context;
};
