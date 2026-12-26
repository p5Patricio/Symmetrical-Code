import ClosingSection from '../components/sections/ClosingSection.astro';
import HeroSection from '../components/sections/HeroSection.astro';
import ServicesSection from '../components/sections/ServicesSection.astro';
import ServiceHero from '../components/service/ServiceHero.astro';
import { servicesData } from '../data/services';
import type { FluteDriver, FluteTick } from '../lib/flute/mount';
import { createFrame } from '../lib/flute/scene';
import { startClosing } from '../scripts/closing';
import { startHero } from '../scripts/hero';
import { startServiceHero } from '../scripts/serviceHero';
import { startServicesStage } from '../scripts/servicesStage';
import { answerMedia, render } from './render';

const glass = vi.hoisted(() => ({ driver: undefined as FluteDriver | undefined }));
vi.mock('../lib/flute/mount', () => ({
  mountFlute: (_host: HTMLElement, driver: FluteDriver) => {
    glass.driver = driver;
    return () => {};
  },
}));

const glassAt = (tick: Partial<FluteTick>) => {
  const frame = createFrame();
  glass.driver!(frame, { width: 1440, height: 900, time: 0, dt: 1 / 60, age: 9, still: false, ...tick });
  return Array.from(frame.segs);
};

describe('glass columns', () => {
  // Motion allowed, on a screen tall enough for the pinned services.
  beforeEach(() => void answerMedia((query) => query.includes('min-height')));

  it.each([
    ['hero', HeroSection, startHero, {}],
    ['services', ServicesSection, startServicesStage, {}],
    ['closing', ClosingSection, startClosing, {}],
    ['service page', ServiceHero, startServiceHero, { service: servicesData[5], whatsapp: 'https://wa.me/1' }],
  ] as const)('stay still in the %s while the page is not scrolled', async (_, component, start, props) => {
    const page = await render(component, { lang: 'es', ...props });
    start(page.querySelector<HTMLElement>('section, header')!);
    const first = glassAt({ time: 1 });
    expect(first.some((v) => v !== 0)).toBe(true);
    expect(glassAt({ time: 2.7 })).toEqual(first);
    expect(glassAt({ time: 5.1 })).toEqual(first);
  });
});
