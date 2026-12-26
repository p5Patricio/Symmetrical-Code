import { blendTones, tonesOf } from '../lib/flute/accent';
import { createFollower } from '../lib/flute/follow';
import { mountFlute, type FluteDriver } from '../lib/flute/mount';
import { IN_VIEW, ramp, releaseBorders, shutterProfile, smooth } from '../lib/flute/profiles';
import { createShutter } from '../lib/flute/shutter';
import { matches, watchMedia } from './media';
import { getLenis } from './smoothScroll';

/** The stylesheet pins the stage with this same query and widens it at this same width. */
const PINNED = '(scripting: enabled) and (prefers-reduced-motion: no-preference) and (min-height: 500px)';
const WIDE = 900;
/** Share of a service the scroll has to go past its border before the stage changes. */
const SLACK = 0.04;
/** How far the glass leans in when the scroll gets near the next service. */
const LEAN = 0.3;

/**
 * Turns the list of services into a pinned stage. All six names stay in sight; the scroll
 * chooses one, and the glass closes over its flower and opens on the next. The flower
 * stands on the axis of the glass, so the picture looks the same turned 180° around it.
 * With reduced motion, or on very short screens, the page keeps the plain list.
 */
export function startServicesStage(section: HTMLElement): () => void {
  const track = section.querySelector<HTMLElement>('.svc__track')!;
  const list = section.querySelector<HTMLElement>('.svc__list')!;
  const items = Array.from(list.querySelectorAll<HTMLElement>('.svc__item'));
  const flower = list.querySelector<HTMLElement>('.svc__flower')!;
  const tones = items.map((item) => tonesOf(item.dataset.accent!, item.dataset.accentDeep!));
  const count = items.length;
  let active = 0;
  let unpin: (() => void) | null = null;

  const setActive = (index: number) => {
    active = index;
    items.forEach((item, i) => {
      item.toggleAttribute('data-active', i === index);
      item.querySelector('.svc__pick')?.setAttribute('aria-current', String(i === index));
    });
  };

  const show = (index: number, instant = false) => {
    const box = track.getBoundingClientRect();
    const top = box.top + window.scrollY + ((index + 0.5) / count) * (box.height - window.innerHeight);
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(top, { immediate: instant });
    else window.scrollTo({ top, behavior: instant ? 'instant' : 'smooth' });
  };

  const createDriver = (): FluteDriver => {
    const shutter = createShutter();
    const above = createFollower();
    const below = createFollower();

    return (frame, { width, height, dt }) => {
      const box = track.getBoundingClientRect();
      const view = window.innerHeight;
      const wide = window.innerWidth >= WIDE;

      const at = ramp(0, box.height - view, -box.top) * count;
      if (at > active + 1 + SLACK || at < active - SLACK) {
        setActive(Math.min(count - 1, Math.floor(at)));
      }

      const inside = at - active;
      const hasNeighbour = inside < 0.5 ? active > 0 : active < count - 1;
      const lean = hasNeighbour ? LEAN * smooth(0.15, 0.5, Math.abs(inside - 0.5)) : 0;
      const { from, to, mix, shut, turnFrom, turnTo } = shutter(active, dt);

      const size = flower.offsetWidth;
      const x = flower.offsetLeft + size / 2;
      const y = flower.offsetTop + size / 2;
      const columns = wide ? 12 : 6;
      shutterProfile(frame, {
        width,
        height,
        columns,
        first: wide ? 5 : 0,
        x,
        y,
        size,
        shut: shut + (1 - shut) * lean,
        enter: smooth(0, 1, ramp(view * 0.9, view * 0.05, box.top)),
      });
      releaseBorders(frame, {
        height,
        above: above(Math.max(0, box.top), dt),
        below: wide ? below(Math.max(0, view - box.bottom), dt) : IN_VIEW,
        mirror: true,
      });

      const picture = (index: number, turn: number, opacity: number) => ({
        index,
        x,
        y,
        size: size * (1 - 0.14 * shut),
        turn: turn * 0.5 + (inside - 0.5) * 0.12,
        opacity,
      });
      frame.gain = 1;
      frame.pictures = [picture(from, turnFrom, 1 - mix), picture(to, turnTo, mix)];
      // The outermost columns keep the blue of the brand on both sides of the flower.
      frame.accent = {
        ...blendTones(tones[from], tones[to], mix),
        box: [x, y, size * 0.95],
        reach: (width / columns) * (wide ? 2.6 : 3),
      };
    };
  };

  /** On the stage the names are buttons that lead to their service. */
  const pin = () => {
    const names = items.map((item) => item.querySelector<HTMLElement>('.svc__name')!);
    names.forEach((name, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'svc__pick';
      button.append(...name.childNodes);
      button.addEventListener('click', () => show(i));
      name.append(button);
    });
    const glass = section.querySelector('template')!.content.firstElementChild!.cloneNode(true) as HTMLElement;
    list.before(glass);
    const unmount = mountFlute(glass, createDriver(), { pictures: list });
    setActive(active);
    return () => {
      unmount();
      glass.remove();
      names.forEach((name) => name.replaceChildren(...name.firstElementChild!.childNodes));
    };
  };

  const update = () => {
    if (matches(PINNED) === Boolean(unpin)) return;
    if (unpin) {
      unpin();
      unpin = null;
    } else unpin = pin();
  };

  items.forEach((item, i) =>
    item.querySelector('.svc__link')!.addEventListener('focus', () => {
      if (unpin && i !== active) show(i, true);
    }),
  );
  update();
  const unwatch = watchMedia(PINNED, update);
  return () => {
    unwatch();
    unpin?.();
  };
}
