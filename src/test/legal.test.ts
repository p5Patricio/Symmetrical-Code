import { screen } from '@testing-library/dom';
import { CONTACT_EMAIL } from '../data/contact';
import { LANGS, copyOf } from '../i18n';
import LegalView from '../views/LegalView.astro';
import { render } from './render';

describe.each(LANGS)('legal pages (%s)', (lang) => {
  const { legal } = copyOf(lang);

  it.each(['privacy', 'terms'] as const)('%s has its title and every section, with the e-mail filled in', async (page) => {
    const body = await render(LegalView, { lang, page });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(legal[page].title);
    const headings = Array.from(body.querySelectorAll('section h2')).map((el) => el.lastElementChild?.textContent);
    expect(headings).toEqual(legal[page].sections.map(({ title }) => title));
    expect(body.querySelector('main')!.innerHTML).not.toMatch(/\{\{/);
  });

  it('turns the contact e-mail into a link', async () => {
    const body = await render(LegalView, { lang, page: 'privacy' });
    const links = body.querySelectorAll('main section a[href^="mailto:"]');
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expect(link).toHaveAttribute('href', `mailto:${CONTACT_EMAIL}`);
      expect(link.textContent?.trim()).toBe(CONTACT_EMAIL);
    }
  });

  it('links the terms to the privacy notice of the same language', async () => {
    const body = await render(LegalView, { lang, page: 'terms' });
    const link = body.querySelector('main section p a:not([href^="mailto:"])');
    expect(link).toHaveAttribute('href', lang === 'es' ? '/privacidad' : '/en/privacy');
  });
});
