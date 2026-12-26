import type { APIRoute } from 'astro';
import { LANGS } from '../i18n';
import { ALL_PAGES, pathOf, type PageKey } from '../i18n/routes';

const priorityOf = (page: PageKey) =>
  page === 'home' ? '1.0' : page === 'projects' ? '0.9' : page.startsWith('service/') ? '0.8' : '0.3';

/** Every page in both languages, each entry listing its translation. */
export const GET: APIRoute = ({ site }) => {
  const urlOf = (path: string) => new URL(path, site).href;
  const entries = ALL_PAGES.flatMap((page) =>
    LANGS.map((lang) => {
      const alternates = LANGS.map(
        (other) => `    <xhtml:link rel="alternate" hreflang="${other}" href="${urlOf(pathOf(page, other))}"/>`,
      );
      return [
        '  <url>',
        `    <loc>${urlOf(pathOf(page, lang))}</loc>`,
        ...alternates,
        `    <priority>${priorityOf(page)}</priority>`,
        '  </url>',
      ].join('\n');
    }),
  );
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${entries.join('\n')}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
};
