import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { servicesData } from '../data/services';
import { FLOWER_BY_SERVICE, getServiceFlower } from '../data/flowers';
import ServiceHero from '../components/service/ServiceHero';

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

describe('ServiceHero', () => {
  it('shows the flower as a described image that loads first', () => {
    const flower = getServiceFlower('nube-aws')!;
    const { container } = render(
      <MemoryRouter>
        <ServiceHero
          title="AWS"
          lead=""
          statement=""
          whatsapp="https://wa.me/1"
          flower={flower}
          flowerAlt="Blue poppy"
          accent="#55aaff"
          accentDeep="#0b5fb0"
        />
      </MemoryRouter>,
    );
    const img = screen.getByRole('img', { name: 'Blue poppy' });
    expect(img).toHaveAttribute('src', '/flora/poppy.webp');
    expect(img).toHaveAttribute('srcset', '/flora/poppy-640w.webp 640w, /flora/poppy.webp 1024w');
    expect(img).toHaveAttribute('fetchpriority', 'high');
    expect(img).not.toHaveAttribute('loading');
    expect(container.querySelectorAll('.sv-hero__flower')).toHaveLength(1);
  });
});
