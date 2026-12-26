import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import Footer from '../components/layout/Footer';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'es', resolvedLanguage: 'es' },
  }),
}));

const LocationProbe = () => <span data-testid="location">{useLocation().pathname}</span>;

const renderFooter = (path = '/') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="*"
          element={
            <>
              <Footer />
              <LocationProbe />
            </>
          }
        />
      </Routes>
    </MemoryRouter>,
  );

describe('Footer', () => {
  it('shows the 3D logo, the contact details and the project call to action', () => {
    renderFooter();

    expect(screen.getByRole('img', { name: 'Symmetrical Code' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'footer.contact_title' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'contacto@symmetricalcode.com' })).toHaveAttribute(
      'href',
      'mailto:contacto@symmetricalcode.com',
    );
    expect(screen.getByText('footer.schedule')).toBeInTheDocument();
    expect(screen.getByText('footer.location')).toBeInTheDocument();

    const cta = screen.getByRole('link', { name: 'footer.cta' });
    expect(cta).toHaveAttribute('href', 'https://wa.me/524737374224');
    expect(cta).toHaveAttribute('target', '_blank');
  });

  it('links the social networks with self-hosted brand icons in a new tab', () => {
    renderFooter();

    for (const [label, href] of [
      ['Instagram', 'https://www.instagram.com/symmetrical.code'],
      ['LinkedIn', 'https://www.linkedin.com/company/symmetrical-code'],
      ['Facebook', 'https://www.facebook.com/profile.php?id=61591503452553'],
      ['WhatsApp', 'https://wa.me/524737374224'],
    ]) {
      const link = screen.getByRole('link', { name: label });
      expect(link).toHaveAttribute('href', href);
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      expect(link.querySelector('img')?.getAttribute('src')).toMatch(/^\/icons\/social\/.+\.svg$/);
    }
  });

  it('copies the contact email and announces it', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    renderFooter();

    await userEvent.click(screen.getByRole('button', { name: 'footer.contact_copy_email' }));

    expect(writeText).toHaveBeenCalledWith('contacto@symmetricalcode.com');
    expect(await screen.findByText('footer.email_copied')).toBeInTheDocument();
  });

  it('marks the current legal page', () => {
    renderFooter('/terminos');

    expect(screen.getByRole('link', { name: 'footer.terms' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'footer.privacy' })).not.toHaveAttribute('aria-current');
  });
});
