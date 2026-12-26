import type { Lang } from './index';

/**
 * Every page of the site and its address in each language. Spanish slugs are the ones
 * the site has always had; `servicesData` is identified by them.
 */
const SERVICE_SLUG_EN = {
  'software-empresarial': 'enterprise-software',
  'inteligencia-artificial': 'artificial-intelligence',
  'desarrollo-web-movil': 'web-and-mobile',
  ciberseguridad: 'cybersecurity',
  'diseno-ui-ux': 'ui-ux-design',
  'nube-aws': 'aws-cloud',
} as const;

export type ServiceSlug = keyof typeof SERVICE_SLUG_EN;
export type PageKey = 'home' | 'projects' | 'privacy' | 'terms' | `service/${ServiceSlug}`;

export const SERVICE_SLUGS = Object.keys(SERVICE_SLUG_EN) as ServiceSlug[];

const FIXED: Record<Exclude<PageKey, `service/${string}`>, Record<Lang, string>> = {
  home: { es: '/', en: '/en' },
  projects: { es: '/proyectos', en: '/en/projects' },
  privacy: { es: '/privacidad', en: '/en/privacy' },
  terms: { es: '/terminos', en: '/en/terms' },
};

export const ALL_PAGES: PageKey[] = [
  'home',
  'projects',
  ...SERVICE_SLUGS.map((slug): PageKey => `service/${slug}`),
  'privacy',
  'terms',
];

export const serviceSlug = (slug: ServiceSlug, lang: Lang): string => (lang === 'es' ? slug : SERVICE_SLUG_EN[slug]);

export const servicePage = (slug: string): PageKey => `service/${slug as ServiceSlug}`;

export function pathOf(page: PageKey, lang: Lang): string {
  if (!page.startsWith('service/')) return FIXED[page as keyof typeof FIXED][lang];
  const slug = serviceSlug(page.slice('service/'.length) as ServiceSlug, lang);
  return lang === 'es' ? `/servicios/${slug}` : `/en/services/${slug}`;
}

/** Address of a section of the home page. */
export const sectionPath = (id: string, lang: Lang): string => `${pathOf('home', lang)}#${id}`;
