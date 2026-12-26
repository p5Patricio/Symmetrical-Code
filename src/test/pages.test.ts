import { screen } from '@testing-library/dom';
import NotFound from '../pages/404.astro';
import { GET as sitemap } from '../pages/sitemap.xml';
import { LANGS, type Lang } from '../i18n';
import { ALL_PAGES, SERVICE_SLUGS, pathOf, type PageKey } from '../i18n/routes';
import { inlineScripts } from '../layouts/inlineScripts';
import HomeView from '../views/HomeView.astro';
import LegalView from '../views/LegalView.astro';
import ProjectsView from '../views/ProjectsView.astro';
import ServiceView from '../views/ServiceView.astro';
import { htmlOf, render } from './render';

const site = 'https://www.symmetricalcode.com';
const views: [PageKey, unknown, object][] = [
  ['home', HomeView, {}],
  ['projects', ProjectsView, {}],
  ['privacy', LegalView, { page: 'privacy' }],
  ['terms', LegalView, { page: 'terms' }],
  ...SERVICE_SLUGS.map((slug): [PageKey, unknown, object] => [`service/${slug}`, ServiceView, { slug }]),
];
const cases = LANGS.flatMap((lang) => views.map(([page, view, props]) => [lang, page, view, props] as const));

const parse = async (view: unknown, props: object) =>
  new DOMParser().parseFromString(await htmlOf(view, props as Record<string, unknown>), 'text/html');

describe('every page', () => {
  it.each(cases)('%s %s says its language, its address and its translation', async (lang, page, view, props) => {
    const doc = await parse(view, { lang, ...props });
    const href = (selector: string) => doc.querySelector(selector)?.getAttribute('href');
    const urlOf = (other: Lang) => new URL(pathOf(page, other), site).href;
    expect(doc.documentElement.lang).toBe(lang);
    expect(doc.querySelectorAll('h1')).toHaveLength(1);
    expect(doc.querySelectorAll('main#main')).toHaveLength(1);
    expect(doc.title).not.toBe('');
    expect(href('link[rel="canonical"]')).toBe(urlOf(lang));
    expect(href('link[hreflang="es"]')).toBe(urlOf('es'));
    expect(href('link[hreflang="en"]')).toBe(urlOf('en'));
    expect(href('link[hreflang="x-default"]')).toBe(urlOf('es'));
    expect(href('[data-lang]')).toBe(pathOf(page, lang === 'es' ? 'en' : 'es'));
  });

  it.each(cases)('%s %s only links to pages that exist, in its own language', async (lang, _page, view, props) => {
    const doc = await parse(view, { lang, ...props });
    const known = ALL_PAGES.map((other) => pathOf(other, lang));
    const links = Array.from(doc.querySelectorAll<HTMLAnchorElement>('a[href^="/"]:not([data-lang])'));
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) expect(known).toContain(link.getAttribute('href')!.split('#')[0]);
    for (const link of doc.querySelectorAll('a[href^="#"]:not([data-to-top])')) {
      expect(doc.querySelector(link.getAttribute('href')!), link.outerHTML).not.toBeNull();
    }
  });

  it.each(cases)('%s %s only has the inline scripts the hosting rules allow', async (lang, _page, view, props) => {
    const doc = await parse(view, { lang, ...props });
    const inline = Array.from(doc.querySelectorAll('script:not([src]):not([type])')).map((el) => el.textContent);
    expect(inline).toContain(inlineScripts.theme);
    for (const code of inline) expect(Object.values(inlineScripts)).toContain(code);
    expect(doc.querySelector('[onclick], [onload], [onerror]')).toBeNull();
  });
});

it('answers unknown addresses in both languages, out of the search results', async () => {
  const doc = await parse(NotFound, {});
  expect(doc.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex');
  expect(doc.querySelector('link[rel="canonical"]')).toBeNull();
  await render(NotFound);
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Aquí no hay nada');
  expect(screen.getByRole('link', { name: 'Ir al inicio' })).toHaveAttribute('href', '/');
  expect(screen.getByRole('link', { name: 'Go to the home page' })).toHaveAttribute('href', '/en');
});

it('lists every page in both languages in the sitemap', async () => {
  const response = (sitemap as unknown as (context: object) => Response)({ site: new URL(site) });
  const xml = await response.text();
  const listed = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), (match) => match[1]);
  expect(listed.sort()).toEqual(ALL_PAGES.flatMap((page) => LANGS.map((lang) => new URL(pathOf(page, lang), site).href)).sort());
});
