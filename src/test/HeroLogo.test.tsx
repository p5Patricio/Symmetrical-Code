import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it } from 'vitest';
import HeroSection from '../components/sections/HeroSection';
import brandSvg from '../../brand/logo-mark.svg?raw';
import servedSvg from '../../public/favicon.svg?raw';

it('shows the brand SVG in the hero, not a bitmap', () => {
  const { container } = render(<HeroSection />, { wrapper: MemoryRouter });
  expect(container.querySelector('.hero__mark')).toHaveAttribute('src', '/favicon.svg');
  expect(servedSvg).toBe(brandSvg);
});
