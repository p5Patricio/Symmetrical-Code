import { screen } from '@testing-library/dom';
import { FLOWER_BY_SERVICE, getServiceFlower } from '../data/flowers';
import { servicesData } from '../data/services';
import ServiceView from '../views/ServiceView.astro';
import { render } from './render';

// Vite lists the files without loading them; keys look like "/public/flora/rose.webp".
const shipped = Object.keys(import.meta.glob('/public/flora/*', { query: '?url' })).map((key) =>
  key.replace('/public', ''),
);

const hue = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
  const max = Math.max(r, g, b);
  const span = max - Math.min(r, g, b);
  const turn = max === r ? (g - b) / span : max === g ? (b - r) / span + 2 : (r - g) / span + 4;
  return (turn * 60 + 360) % 360;
};

describe('service flowers', () => {
  it('gives every service its own flower', () => {
    const species = servicesData.map((s) => getServiceFlower(s.slug)?.species);
    expect(species).not.toContain(undefined);
    expect(new Set(species).size).toBe(servicesData.length);
    expect(Object.keys(FLOWER_BY_SERVICE).sort()).toEqual(servicesData.map((s) => s.slug).sort());
  });

  it('ships exactly two sizes of every flower and no 3D models', () => {
    const expected = Object.values(FLOWER_BY_SERVICE).flatMap(({ still }) => [`${still}.webp`, `${still}-640w.webp`]);
    expect([...shipped].sort()).toEqual(expected.sort());
  });

  it('gives AWS the blue poppy and a blue accent, far from the pink of design', () => {
    const aws = servicesData.find((s) => s.slug === 'nube-aws')!;
    expect(getServiceFlower(aws.slug)?.species).toBe('poppy');
    for (const colour of [aws.accentColor, aws.accentColorLight]) {
      expect(hue(colour)).toBeGreaterThan(195);
      expect(hue(colour)).toBeLessThan(225);
    }
  });
});

describe('service pages', () => {
  it.each(servicesData.map((s) => [s.slug, s] as const))('shows %s in its own colour', async (slug, service) => {
    const page = await render(ServiceView, { lang: 'es', slug });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(service.titleEs);
    expect(page.querySelector<HTMLElement>('.sv')!.style.getPropertyValue('--a-dark')).toBe(service.accentColor);
    for (const faq of service.faqs) expect(screen.getByText(faq.questionEs)).toBeInTheDocument();
    expect(page.querySelectorAll('.garden a')).toHaveLength(servicesData.length - 1);
  });

  it('writes the WhatsApp message with the name of the service', async () => {
    await render(ServiceView, { lang: 'en', slug: 'nube-aws' });
    const link = screen.getByRole('link', { name: 'Quote via WhatsApp' });
    expect(decodeURIComponent(link.getAttribute('href')!)).toContain('AWS Cloud Implementations');
  });

  it('shows the flower as a described image that loads first', async () => {
    const page = await render(ServiceView, { lang: 'es', slug: 'nube-aws' });
    const flower = page.querySelector('.sv-hero__flower')!;
    expect(flower).toHaveAttribute('src', '/flora/poppy.webp');
    expect(flower).toHaveAttribute('srcset', '/flora/poppy-640w.webp 640w, /flora/poppy.webp 1024w');
    expect(flower).toHaveAttribute('fetchpriority', 'high');
    expect(flower).not.toHaveAttribute('loading');
    expect(flower.getAttribute('alt')).toMatch(/^Amapola/);
  });

  it('makes no promise the studio cannot back', () => {
    const copy = JSON.stringify(servicesData);
    expect(copy).not.toMatch(/24\/7|24 horas|grado bancario|bank-grade|garantizad|guaranteed|\b(?!100%)\d+%/i);
  });
});
