import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ServiceDetailPage from '../pages/ServiceDetailPage';
import { servicesData } from '../data/services';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, values?: { title?: string }) => (values?.title ? `${key} ${values.title}` : key),
    i18n: { language: 'es' },
  }),
}));

const show = (slug: string) =>
  render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[`/servicios/${slug}`]}>
        <Routes>
          <Route path="/servicios/:slug" element={<ServiceDetailPage />} />
        </Routes>
      </MemoryRouter>
    </HelmetProvider>,
  );

describe('ServiceDetailPage', () => {
  afterEach(cleanup);

  it.each(servicesData.map((s) => [s.slug, s] as const))('shows %s in its own colour', (slug, service) => {
    const { container } = show(slug);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(service.titleEs);
    expect(container.querySelector<HTMLElement>('.sv')!.style.getPropertyValue('--a-dark')).toBe(service.accentColor);
    for (const faq of service.faqs) expect(screen.getByText(faq.questionEs)).toBeInTheDocument();
    expect(container.querySelectorAll('.garden a')).toHaveLength(servicesData.length - 1);
  });

  it('writes the WhatsApp message with the name of the service', () => {
    show('nube-aws');
    const link = screen.getByRole('link', { name: 'serviceDetail.cta_whatsapp' });
    expect(decodeURIComponent(link.getAttribute('href')!)).toContain('Implementaciones en la nube de AWS');
  });

  it('explains when the service does not exist', () => {
    show('no-existe');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('serviceDetail.not_found_title');
  });

  it('makes no promise the studio cannot back', () => {
    const copy = JSON.stringify(servicesData);
    expect(copy).not.toMatch(/24\/7|24 horas|grado bancario|bank-grade|garantizad|guaranteed|\b(?!100%)\d+%/i);
  });
});
