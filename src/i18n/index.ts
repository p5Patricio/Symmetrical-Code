import es from './locales/es.json';
import en from './locales/en.json';

export type Lang = 'es' | 'en';
export type Copy = typeof es;

export const LANGS: Lang[] = ['es', 'en'];
export const LOCALE: Record<Lang, string> = { es: 'es_MX', en: 'en_US' };

const COPY: Record<Lang, Copy> = { es, en: en as Copy };

/** All the texts of the site in one language. */
export const copyOf = (lang: Lang): Copy => COPY[lang];

export const otherLang = (lang: Lang): Lang => (lang === 'es' ? 'en' : 'es');

/** Puts values in the `{{name}}` gaps of a text. */
export const fill = (text: string, values: Record<string, string | number>): string =>
  text.replace(/\{\{\s*(\w+)\s*\}\}/g, (gap, name: string) => (name in values ? String(values[name]) : gap));
