import { createHash } from 'node:crypto';
import vercel from '../../vercel.json';
import { fill } from '../i18n';
import { ALL_PAGES, pathOf } from '../i18n/routes';
import { inlineScripts } from '../layouts/inlineScripts';
import { servicesData } from '../data/services';
import { seoOf } from '../data/seo';

describe('addresses', () => {
  it('keeps every Spanish address of the previous site', () => {
    expect(ALL_PAGES.map((page) => pathOf(page, 'es'))).toEqual([
      '/',
      '/proyectos',
      '/servicios/software-empresarial',
      '/servicios/inteligencia-artificial',
      '/servicios/desarrollo-web-movil',
      '/servicios/ciberseguridad',
      '/servicios/diseno-ui-ux',
      '/servicios/nube-aws',
      '/privacidad',
      '/terminos',
    ]);
  });

  it('gives every page its own English address under /en', () => {
    const english = ALL_PAGES.map((page) => pathOf(page, 'en'));
    expect(english[0]).toBe('/en');
    for (const path of english) expect(path).toMatch(/^\/en(\/[a-z-]+)*$/);
    expect(new Set(english).size).toBe(ALL_PAGES.length);
  });

  it('covers every service', () => {
    for (const { slug } of servicesData) expect(ALL_PAGES).toContain(`service/${slug}`);
  });

  it('describes every page to search engines in both languages', () => {
    for (const lang of ['es', 'en'] as const) {
      const titles = ALL_PAGES.map((page) => seoOf(page, lang).title);
      expect(new Set(titles).size).toBe(ALL_PAGES.length);
      for (const page of ALL_PAGES) expect(seoOf(page, lang).description.length).toBeGreaterThan(40);
    }
  });
});

describe('fill', () => {
  it('puts the values in the text', () => {
    expect(fill('{{title}}, screen {{n}} of {{total}}', { title: 'TravelApp', n: 1, total: 4 })).toBe(
      'TravelApp, screen 1 of 4',
    );
  });
});

describe('hosting rules', () => {
  const csp = vercel.headers[0].headers.find(({ key }) => key === 'Content-Security-Policy')!.value;

  it('allows exactly the inline scripts of the site by their hash', () => {
    const allowed = csp.match(/'sha256-[^']+'/g) ?? [];
    const used = Object.values(inlineScripts).map(
      (code) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`,
    );
    expect(allowed.sort()).toEqual(used.sort());
    expect(csp).not.toMatch(/script-src[^;]*unsafe/);
  });

  it('does not answer unknown addresses with the home page', () => {
    expect('rewrites' in vercel).toBe(false);
  });

  it('sends English browsers from the home page to /en, unless they come from inside the site', () => {
    const rule = vercel.redirects.find(({ source }) => source === '/')!;
    const language = new RegExp(`^${rule.has![0].value}$`);
    // Either signal keeps the visitor here: some browsers hide the referrer, old ones lack the other.
    const [fetchSite, referer] = rule.missing!;
    const inside = new RegExp(`^${referer.value}$`);
    expect(fetchSite).toEqual({ type: 'header', key: 'sec-fetch-site', value: 'same-origin' });
    expect(referer.key).toBe('referer');
    expect(rule).toMatchObject({ destination: '/en', permanent: false });
    expect(language.test('en-US,en;q=0.9,es;q=0.8')).toBe(true);
    expect(language.test('es-MX,es;q=0.9,en;q=0.8')).toBe(false);
    expect(inside.test('https://www.symmetricalcode.com/en')).toBe(true);
    // Prefetches do not say they come from the same origin, so the referrer decides.
    expect(inside.test('https://symmetricalcode.com/en/projects')).toBe(true);
    expect(inside.test('https://symmetrical-code-git-feat-astro.vercel.app/en')).toBe(true);
    expect(inside.test('https://www.google.com/')).toBe(false);
    expect(inside.test('https://evil.example/?www.symmetricalcode.com/')).toBe(false);
  });
});
