import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { ThemeProvider, useTheme } from '../context/ThemeContext';

type StartViewTransition = (callback: () => void) => { ready: Promise<void> };

const installStartViewTransition = (fn: StartViewTransition) => {
  Object.defineProperty(document, 'startViewTransition', { value: fn, configurable: true, writable: true });
};

const Toggle = ({ withOrigin }: { withOrigin: boolean }) => {
  const { theme, toggleTheme } = useTheme();
  return (
    <button type="button" onClick={() => toggleTheme(withOrigin ? { x: 10, y: 20 } : undefined)}>
      {theme}
    </button>
  );
};

const mockReducedMotion = (reduce: boolean) => {
  vi.mocked(window.matchMedia).mockImplementation((query: string) => ({
    matches: reduce && query.includes('prefers-reduced-motion'),
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
};

describe('ThemeContext', () => {
  const root = document.documentElement;

  beforeEach(() => {
    localStorage.clear();
    root.className = '';
    root.removeAttribute('data-theme');
    mockReducedMotion(false);
  });

  afterEach(() => {
    Reflect.deleteProperty(document, 'startViewTransition');
    vi.restoreAllMocks();
  });

  it('switches instantly and persists when startViewTransition is unsupported', () => {
    render(
      <ThemeProvider>
        <Toggle withOrigin />
      </ThemeProvider>,
    );
    expect(root).toHaveClass('dark');

    act(() => {
      screen.getByRole('button').click();
    });

    expect(root).toHaveClass('light');
    expect(root).not.toHaveClass('dark');
    expect(root.getAttribute('data-theme')).toBe('light');
    expect(localStorage.getItem('sc-theme')).toBe('light');
    expect(screen.getByRole('button')).toHaveTextContent('light');
  });

  it('runs the theme change inside a view transition when an origin is given', () => {
    const animate = vi.fn();
    root.animate = animate as unknown as typeof root.animate;
    const start = vi.fn<StartViewTransition>((callback) => {
      callback();
      return { ready: Promise.resolve() };
    });
    installStartViewTransition(start);

    render(
      <ThemeProvider>
        <Toggle withOrigin />
      </ThemeProvider>,
    );

    act(() => {
      screen.getByRole('button').click();
    });

    expect(start).toHaveBeenCalledTimes(1);
    expect(root).toHaveClass('light');
    expect(root.getAttribute('data-theme')).toBe('light');
    expect(localStorage.getItem('sc-theme')).toBe('light');
  });

  it('does not start a view transition when no origin is given', () => {
    const start = vi.fn<StartViewTransition>((callback) => {
      callback();
      return { ready: Promise.resolve() };
    });
    installStartViewTransition(start);

    render(
      <ThemeProvider>
        <Toggle withOrigin={false} />
      </ThemeProvider>,
    );

    act(() => {
      screen.getByRole('button').click();
    });

    expect(start).not.toHaveBeenCalled();
    expect(root).toHaveClass('light');
  });

  it('skips the view transition when the user prefers reduced motion', () => {
    mockReducedMotion(true);
    const start = vi.fn<StartViewTransition>((callback) => {
      callback();
      return { ready: Promise.resolve() };
    });
    installStartViewTransition(start);

    render(
      <ThemeProvider>
        <Toggle withOrigin />
      </ThemeProvider>,
    );

    act(() => {
      screen.getByRole('button').click();
    });

    expect(start).not.toHaveBeenCalled();
    expect(root).toHaveClass('light');
    expect(localStorage.getItem('sc-theme')).toBe('light');
  });

  it('hydrates the prerendered dark markup without a mismatch when light is stored', async () => {
    const app = (
      <ThemeProvider>
        <Toggle withOrigin={false} />
      </ThemeProvider>
    );
    const container = document.createElement('div');
    container.innerHTML = renderToString(app); // the server always renders 'dark'
    document.body.appendChild(container);
    localStorage.setItem('sc-theme', 'light');
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    const hydrated = await act(async () => hydrateRoot(container, app));

    expect(consoleError).not.toHaveBeenCalled();
    expect(container.querySelector('button')).toHaveTextContent('light');
    expect(root).toHaveClass('light');
    expect(root).not.toHaveClass('dark');

    act(() => hydrated.unmount());
    container.remove();
    consoleError.mockRestore();
  });
});
