import type { ReactElement } from 'react';
import { cleanup, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FluteTick } from '../components/flute/FluteCanvas';
import ClosingSection from '../components/sections/ClosingSection';
import HeroSection from '../components/sections/HeroSection';
import ServicesSection from '../components/sections/ServicesSection';
import ServiceHero from '../components/service/ServiceHero';
import { FLOWER_BY_SERVICE } from '../data/flowers';
import '../i18n';
import { createFrame, type FluteFrame } from '../lib/flute/scene';

type Driver = (frame: FluteFrame, tick: FluteTick) => void;
const glass = vi.hoisted(() => ({ driver: undefined as Driver | undefined }));

vi.mock('../components/flute/FluteCanvas', () => ({
  default: ({ driver }: { driver: Driver }) => {
    glass.driver = driver;
    return null;
  },
}));

const sections: [string, ReactElement][] = [
  ['hero', <HeroSection />],
  ['services', <ServicesSection />],
  ['closing', <ClosingSection />],
  [
    'service page',
    <ServiceHero
      title="Title"
      lead="Lead"
      statement="Statement"
      whatsapp="https://wa.me/1"
      flower={FLOWER_BY_SERVICE['nube-aws']}
      flowerAlt="Lotus"
      accent="#ee5f98"
      accentDeep="#c2185b"
    />,
  ],
];

const glassAt = (tick: Partial<FluteTick>) => {
  const frame = createFrame();
  glass.driver!(frame, { width: 1440, height: 900, time: 0, dt: 1 / 60, age: 9, still: false, ...tick });
  return Array.from(frame.segs);
};

describe('glass columns', () => {
  beforeEach(() => {
    // Motion allowed, on a screen tall enough for the pinned services.
    vi.mocked(window.matchMedia).mockImplementation(
      (query) =>
        ({
          matches: query.includes('min-height'),
          media: query,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
        }) as unknown as MediaQueryList,
    );
  });
  afterEach(cleanup);

  it.each(sections)('stay still in the %s while the page is not scrolled', (_, section) => {
    render(section, { wrapper: MemoryRouter });
    const first = glassAt({ time: 1 });
    expect(first.some((v) => v !== 0)).toBe(true);
    expect(glassAt({ time: 2.7 })).toEqual(first);
    expect(glassAt({ time: 5.1 })).toEqual(first);
  });
});
