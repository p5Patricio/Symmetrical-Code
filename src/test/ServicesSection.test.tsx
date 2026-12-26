import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { FluteTick } from '../components/flute/FluteCanvas';
import ServicesSection from '../components/sections/ServicesSection';
import { servicesData } from '../data/services';
import { createFrame, type FluteFrame } from '../lib/flute/scene';

const glass = vi.hoisted(() => ({ driver: undefined as ((frame: FluteFrame, tick: FluteTick) => void) | undefined }));

vi.mock('../components/flute/FluteCanvas', () => ({
  default: ({ driver }: { driver: typeof glass.driver }) => {
    glass.driver = driver;
    return null;
  },
}));

// Mock de i18next
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => {
      if (key === 'services.items') {
        return [
          { title: 'Service 1', description: 'Desc 1', bullets: ['B1', 'B2'] },
          { title: 'Service 2', description: 'Desc 2', bullets: ['B3', 'B4'] },
        ];
      }
      return key;
    },
  }),
}));

const renderWithRouter = (ui: React.ReactElement) => {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
};

describe('ServicesSection', () => {
  it('debe renderizar el título de la sección', () => {
    renderWithRouter(<ServicesSection />);
    expect(screen.getByText('services.title')).toBeInTheDocument();
  });

  it('debe renderizar la lista de servicios mockeados', () => {
    renderWithRouter(<ServicesSection />);
    expect(screen.getByText('Service 1')).toBeInTheDocument();
    expect(screen.getByText('Service 2')).toBeInTheDocument();
  });

  it('debe mostrar la descripción de cada servicio', () => {
    renderWithRouter(<ServicesSection />);
    expect(screen.getByText('Desc 1')).toBeInTheDocument();
    expect(screen.getByText('Desc 2')).toBeInTheDocument();
  });

  it('las tarjetas ya no muestran un link de contacto propio', () => {
    renderWithRouter(<ServicesSection />);
    expect(screen.queryByRole('link', { name: /contact\.label/i })).not.toBeInTheDocument();
  });
});

/** Answers every media query: true = tall screen with scripts and motion allowed. */
const media = (matches: boolean) =>
  vi.mocked(window.matchMedia).mockImplementation(
    (query) =>
      ({ matches, media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() }) as unknown as MediaQueryList,
  );

describe('ServicesSection as a plain list (reduced motion, very short screens)', () => {
  it('shows every service with its link and nothing to press', () => {
    const { container } = renderWithRouter(<ServicesSection />);
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(2);
    expect(screen.getAllByRole('link')).toHaveLength(2);
    expect(screen.getByRole('link', { name: /Service 1/ })).toHaveAttribute('href', '/servicios/software-empresarial');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(container.querySelector('[aria-expanded]')).toBeNull();
  });

  it('gives each service the colour and the flower of its page', () => {
    const { container } = renderWithRouter(<ServicesSection />);
    const items = container.querySelectorAll<HTMLElement>('.svc__item');
    expect(items).toHaveLength(2);
    items.forEach((item, i) => {
      expect(item.style.getPropertyValue('--a-dark')).toBe(servicesData[i].accentColor);
      expect(item.style.getPropertyValue('--a-light')).toBe(servicesData[i].accentColorLight);
    });
    const flowers = Array.from(container.querySelectorAll('img'));
    expect(flowers.map((img) => img.getAttribute('src'))).toEqual(['/flora/lily.webp', '/flora/orchid.webp']);
    flowers.forEach((img) => {
      expect(img).toHaveAttribute('alt', '');
      expect(img).toHaveAttribute('loading', 'lazy');
      expect(img).toHaveAttribute('width');
      expect(img).toHaveAttribute('height');
    });
  });
});

describe('ServicesSection as a pinned stage', () => {
  const STEP = 400;
  const scrolled = vi.fn();

  /** Puts the page `steps` services into the stage and draws one frame. */
  const ride = (steps: number) => {
    const track = document.querySelector('.svc__track')!;
    const height = window.innerHeight + 2 * STEP;
    const top = -steps * STEP;
    vi.spyOn(track, 'getBoundingClientRect').mockReturnValue({ top, height, bottom: top + height } as DOMRect);
    act(() => glass.driver!(createFrame(), { width: 1440, height: 900, time: 0, dt: 1 / 60, age: 9, still: false }));
  };
  const current = () =>
    screen.getAllByRole('button').filter((b) => b.getAttribute('aria-current') === 'true').map((b) => b.textContent);

  beforeEach(() => {
    media(true);
    scrolled.mockClear();
    vi.stubGlobal('scrollTo', scrolled);
    renderWithRouter(<ServicesSection />);
    ride(0);
  });
  afterEach(() => {
    media(false);
    vi.unstubAllGlobals();
  });

  it('keeps all names in sight and marks the first one', () => {
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Service 1', 'Service 2']);
    expect(current()).toEqual(['Service 1']);
  });

  it('follows the scroll to the next service and back', () => {
    ride(1.5);
    expect(current()).toEqual(['Service 2']);
    ride(0.5);
    expect(current()).toEqual(['Service 1']);
  });

  it('does not flicker when the scroll rests on the border of two services', () => {
    ride(1.1);
    expect(current()).toEqual(['Service 2']);
    ride(0.99);
    expect(current()).toEqual(['Service 2']);
  });

  it('takes the page to a service when its name is pressed', () => {
    fireEvent.click(screen.getByRole('button', { name: 'Service 2' }));
    expect(scrolled).toHaveBeenCalledWith({ top: 1.5 * STEP, behavior: 'smooth' });
  });

  it('lets assistive technology read every service, and shows the one that gets the focus', () => {
    expect(screen.getAllByRole('link')).toHaveLength(2);
    fireEvent.focus(screen.getByRole('link', { name: /Service 1/ }));
    expect(scrolled).not.toHaveBeenCalled();
    fireEvent.focus(screen.getByRole('link', { name: /Service 2/ }));
    expect(scrolled).toHaveBeenCalledWith({ top: 1.5 * STEP, behavior: 'instant' });
  });
});
