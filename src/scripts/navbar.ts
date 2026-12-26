import { pageScroll } from './pageScroll';
import { THEME_EVENT, currentTheme, toggleTheme } from './theme';

/** From the bottom of the home page to the top: the first one reached is the current one. */
const SECTIONS = ['contact', 'team', 'process', 'projects', 'services', 'home'];

export function startNavbar(bar: HTMLElement, sheet: HTMLElement): void {
  const isHome = bar.dataset.home !== undefined;
  const links = [bar, sheet].flatMap((root) => Array.from(root.querySelectorAll<HTMLAnchorElement>('[data-section]')));
  const menu = bar.querySelector<HTMLButtonElement>('#nav-menu-toggle')!;
  const themeButton = bar.querySelector<HTMLButtonElement>('[data-theme-toggle]')!;

  const markSection = () => {
    if (!isHome) return;
    const current = SECTIONS.find((id) => {
      const el = document.getElementById(id);
      return el && window.scrollY >= el.offsetTop - 180;
    });
    for (const link of links) {
      if (link.dataset.section === current) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  };

  const setMenu = (open: boolean, focus = true) => {
    if (open === !sheet.hidden) return;
    sheet.hidden = !open;
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', (open ? menu.dataset.close : menu.dataset.open) ?? '');
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) sheet.querySelector('a')?.focus();
    else if (focus) menu.focus({ preventScroll: true });
  };

  const onScroll = () => {
    const scrolled = window.scrollY > 8;
    bar.dataset.scrolled = String(scrolled);
    bar.classList.toggle('bg-ink', scrolled);
    setMenu(false);
    markSection();
  };

  const labelTheme = () => {
    const label = (currentTheme() === 'dark' ? themeButton.dataset.toLight : themeButton.dataset.toDark) ?? '';
    themeButton.setAttribute('aria-label', label);
    themeButton.title = label;
  };

  menu.addEventListener('click', () => setMenu(sheet.hidden));
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setMenu(false);
  });
  window.addEventListener('scroll', onScroll, { passive: true });
  themeButton.addEventListener('click', () => toggleTheme(themeButton));
  document.addEventListener(THEME_EVENT, labelTheme);

  for (const link of [...links, ...bar.querySelectorAll<HTMLAnchorElement>('[data-top]')]) {
    link.addEventListener('click', (event) => {
      setMenu(false, false);
      if (!isHome || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      pageScroll(link.dataset.section ?? 'home');
    });
  }
  // The next visit from outside opens in the language chosen here (see layouts/inlineScripts.ts).
  bar.querySelector<HTMLAnchorElement>('[data-lang]')?.addEventListener('click', (event) => {
    try {
      localStorage.setItem('sc-lang', (event.currentTarget as HTMLElement).dataset.lang ?? '');
    } catch {
      // Storage unavailable: the link still opens the other language.
    }
  });

  onScroll();
  labelTheme();
}
