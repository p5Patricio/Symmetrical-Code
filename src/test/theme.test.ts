import { THEME_EVENT, currentTheme, keepThemeOnReturn, toggleTheme } from '../scripts/theme';
import { inlineScripts } from '../layouts/inlineScripts';
import { answerMedia } from './render';

const root = document.documentElement;
const installTransition = () => {
  const start = vi.fn((callback: () => void) => {
    callback();
    return { ready: Promise.resolve() };
  });
  Object.defineProperty(document, 'startViewTransition', { value: start, configurable: true, writable: true });
  return start;
};

describe('theme', () => {
  beforeEach(() => {
    localStorage.clear();
    root.className = '';
    new Function(inlineScripts.theme)();
    root.animate = vi.fn() as unknown as typeof root.animate;
    answerMedia(() => false);
  });
  afterEach(() => Reflect.deleteProperty(document, 'startViewTransition'));

  it('starts dark, or with the stored theme', () => {
    expect(currentTheme()).toBe('dark');
    expect(root).toHaveClass('dark');
    localStorage.setItem('sc-theme', 'light');
    root.className = '';
    new Function(inlineScripts.theme)();
    expect(currentTheme()).toBe('light');
    expect(root).toHaveClass('light');
  });

  it('switches at once and remembers it where view transitions do not exist', () => {
    toggleTheme(document.body);
    expect(root).toHaveClass('light');
    expect(root).not.toHaveClass('dark');
    expect(root).toHaveAttribute('data-theme', 'light');
    expect(localStorage.getItem('sc-theme')).toBe('light');
  });

  it('changes everything, the glass included, before the wave takes its picture', async () => {
    const start = installTransition();
    const redrawn = vi.fn();
    document.addEventListener(THEME_EVENT, redrawn, { once: true });
    start.mockImplementationOnce((callback) => {
      callback();
      expect(root).toHaveClass('light');
      expect(redrawn).toHaveBeenCalledTimes(1);
      return { ready: Promise.resolve() };
    });
    toggleTheme(document.body);
    expect(start).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(root.animate).toHaveBeenCalledTimes(1));
  });

  it('skips the wave under reduced motion', () => {
    answerMedia((query) => query.includes('prefers-reduced-motion'));
    const start = installTransition();
    toggleTheme(document.body);
    expect(start).not.toHaveBeenCalled();
    expect(root).toHaveClass('light');
  });

  it('catches up when Back shows a page kept from before the change', () => {
    keepThemeOnReturn();
    localStorage.setItem('sc-theme', 'light'); // changed on another page
    window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: false }));
    expect(currentTheme()).toBe('dark');
    window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
    expect(currentTheme()).toBe('light');
    expect(root).toHaveClass('light');
  });
});
