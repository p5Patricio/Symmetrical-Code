import { fireEvent, screen } from '@testing-library/dom';
import ServicesSection from '../components/sections/ServicesSection.astro';
import { servicesData } from '../data/services';
import { copyOf } from '../i18n';
import type { FluteDriver } from '../lib/flute/mount';
import { createFrame } from '../lib/flute/scene';
import { startServicesStage } from '../scripts/servicesStage';
import { answerMedia, render } from './render';

const glass = vi.hoisted(() => ({ driver: undefined as FluteDriver | undefined, unmount: vi.fn() }));
vi.mock('../lib/flute/mount', () => ({
  mountFlute: (_host: HTMLElement, driver: FluteDriver) => {
    glass.driver = driver;
    return glass.unmount;
  },
}));

const names = copyOf('es').services.items.map(({ short, title }) => short ?? title);

describe('services as a plain list (no scripts, reduced motion, very short screens)', () => {
  it('shows every service with its link and nothing to press', async () => {
    answerMedia(() => false);
    const page = await render(ServicesSection, { lang: 'es' });
    startServicesStage(page.querySelector<HTMLElement>('.svc')!);
    expect(screen.getAllByRole('heading', { level: 3 }).map((el) => el.textContent)).toEqual(names);
    expect(screen.getAllByRole('link').map((el) => el.getAttribute('href'))).toEqual(
      servicesData.map(({ slug }) => `/servicios/${slug}`),
    );
    expect(screen.queryByRole('button')).toBeNull();
    expect(page.querySelector('.flute')).toBeNull();
  });

  it('gives each service the colour and the flower of its page', async () => {
    const page = await render(ServicesSection, { lang: 'es' });
    const items = Array.from(page.querySelectorAll<HTMLElement>('.svc__item'));
    expect(items.map((el) => el.style.getPropertyValue('--a-dark'))).toEqual(servicesData.map((s) => s.accentColor));
    expect(items.map((el) => el.style.getPropertyValue('--a-light'))).toEqual(
      servicesData.map((s) => s.accentColorLight),
    );
    for (const flower of page.querySelectorAll('img')) {
      expect(flower).toHaveAttribute('alt', '');
      expect(flower).toHaveAttribute('loading', 'lazy');
      expect(flower).toHaveAttribute('width');
      expect(flower).toHaveAttribute('height');
    }
  });
});

describe('services as a pinned stage', () => {
  const STEP = 400;
  const scrolled = vi.fn();
  let stop = () => {};

  /** Puts the page `steps` services into the stage and draws one frame. */
  const ride = (steps: number) => {
    const height = window.innerHeight + names.length * STEP;
    const top = -steps * STEP;
    vi.spyOn(document.querySelector('.svc__track')!, 'getBoundingClientRect').mockReturnValue({
      top,
      height,
      bottom: top + height,
    } as DOMRect);
    glass.driver!(createFrame(), { width: 1440, height: 900, time: 0, dt: 1 / 60, age: 9, still: false });
  };
  const current = () =>
    screen.getAllByRole('button').filter((el) => el.getAttribute('aria-current') === 'true').map((el) => el.textContent);

  beforeEach(async () => {
    answerMedia((query) => query.includes('min-height'));
    scrolled.mockClear();
    vi.stubGlobal('scrollTo', scrolled);
    const page = await render(ServicesSection, { lang: 'es' });
    stop = startServicesStage(page.querySelector<HTMLElement>('.svc')!);
    ride(0);
  });
  afterEach(() => {
    answerMedia(() => false);
    vi.unstubAllGlobals();
  });

  it('keeps all names in sight and marks the first one', () => {
    expect(screen.getAllByRole('button').map((el) => el.textContent)).toEqual(names);
    expect(current()).toEqual([names[0]]);
  });

  it('follows the scroll to the next service and back', () => {
    ride(1.5);
    expect(current()).toEqual([names[1]]);
    ride(0.5);
    expect(current()).toEqual([names[0]]);
  });

  it('does not flicker when the scroll rests on the border of two services', () => {
    ride(1.1);
    expect(current()).toEqual([names[1]]);
    ride(0.99);
    expect(current()).toEqual([names[1]]);
  });

  it('takes the page to a service when its name is pressed', () => {
    fireEvent.click(screen.getByRole('button', { name: names[1] }));
    expect(scrolled).toHaveBeenCalledWith({ top: 1.5 * STEP, behavior: 'smooth' });
  });

  it('shows the service whose link gets the focus', () => {
    const links = screen.getAllByRole('link');
    fireEvent.focus(links[0]);
    expect(scrolled).not.toHaveBeenCalled();
    fireEvent.focus(links[1]);
    expect(scrolled).toHaveBeenCalledWith({ top: 1.5 * STEP, behavior: 'instant' });
  });

  it('goes back to the plain list when it stops', () => {
    stop();
    expect(glass.unmount).toHaveBeenCalled();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getAllByRole('heading', { level: 3 }).map((el) => el.textContent)).toEqual(names);
    expect(document.querySelector('.svc__glass')).toBeNull();
  });
});
