import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { servicesData } from '../data/services';
import { FLOWER_BY_SERVICE, getServiceFlower } from '../data/flowers';
import FlowerStage from '../components/service/FlowerStage';
import { poseAt, shouldLoadLiveFlower } from '../lib/flora/pose';

// Vite lists the files without loading them; keys look like "/public/flora/lotus.glb".
const shipped = new Set(
  Object.keys(import.meta.glob('/public/flora/*', { query: '?url' })).map((key) => key.replace('/public', '')),
);

describe('service flowers', () => {
  it('gives every service its own flower', () => {
    const species = servicesData.map((s) => getServiceFlower(s.slug)?.species);
    expect(species).not.toContain(undefined);
    expect(new Set(species).size).toBe(servicesData.length);
    expect(Object.keys(FLOWER_BY_SERVICE).sort()).toEqual(servicesData.map((s) => s.slug).sort());
  });

  it('ships the model and both still sizes for every flower', () => {
    for (const flower of Object.values(FLOWER_BY_SERVICE)) {
      expect(shipped.has(flower.model), flower.model).toBe(true);
      expect(shipped.has(`${flower.still}.webp`), flower.still).toBe(true);
      expect(shipped.has(`${flower.still}-640w.webp`), flower.still).toBe(true);
      expect(shipped.has(`${flower.still}-160w.webp`), flower.still).toBe(true);
    }
  });

  it('maps the automation service to AWS with the lotus', () => {
    expect(servicesData.some((s) => s.slug === 'automatizacion-analitica')).toBe(false);
    expect(getServiceFlower('nube-aws')?.species).toBe('lotus');
  });
});

describe('FlowerStage', () => {
  it('opens the bud while the hero is pinned', () => {
    expect(poseAt(0).bud).toBeGreaterThan(0.5);
    expect(poseAt(1).bud).toBe(0);
    expect(poseAt(1).scale).toBeGreaterThan(poseAt(0).scale);
    // Out-of-range progress (overscroll) is clamped.
    expect(poseAt(-0.5)).toEqual(poseAt(0));
    expect(poseAt(1.5)).toEqual(poseAt(1));
  });

  it('keeps the static render when the live model is not allowed', () => {
    // The global matchMedia mock reports no match, so (min-width: 1024px) fails.
    expect(shouldLoadLiveFlower()).toBe(false);
    const flower = getServiceFlower('nube-aws')!;
    const { container } = render(<FlowerStage flower={flower} alt="Lotus in 3D" progress={() => 0} />);
    const img = screen.getByRole('img', { name: 'Lotus in 3D' });
    expect(img).toHaveAttribute('src', '/flora/lotus.webp');
    expect(img.getAttribute('srcset')).toContain('/flora/lotus-640w.webp 640w');
    expect(container.querySelector('.flower-stage')).toHaveAttribute('data-live', 'false');
  });
});
