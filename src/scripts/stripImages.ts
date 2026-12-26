import { prefersStill } from './media';

const STRIPS = 6;

/**
 * Pictures below the first screen close like the hero's columns when they scroll into view.
 * Without this script, or under reduced motion, they are plain images.
 */
export function startStripImage(el: HTMLElement): void {
  if (typeof IntersectionObserver === 'undefined' || prefersStill()) return;
  if (el.getBoundingClientRect().top < window.innerHeight) return;

  const image = el.querySelector('img')!;
  const row = document.createElement('div');
  row.className = 'strips__row';
  for (let i = 0; i < STRIPS; i++) {
    const strip = document.createElement('div');
    strip.className = 'strips__strip';
    strip.style.setProperty('--i', String(i));
    strip.style.setProperty('--dir', i % 2 ? '1' : '-1');
    strip.append(image.cloneNode());
    row.append(strip);
  }

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries.some((entry) => entry.isIntersecting);
      if (el.dataset.state === 'plain') el.replaceChildren(row);
      el.dataset.state = visible ? 'in' : 'waiting';
      if (visible) observer.disconnect();
    },
    { threshold: 0.12 },
  );
  observer.observe(el);
}
