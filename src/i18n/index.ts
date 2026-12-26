import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import es from './locales/es.json';
import en from './locales/en.json';

/** The site's primary language: prerendered HTML is always rendered in it. */
const PRERENDER_LANGUAGE = 'es';
const LANGUAGE_STORAGE_KEY = 'i18nextLng';

const isBrowser = typeof window !== 'undefined';
const isPrerenderedPage =
  isBrowser && document.getElementById('root')?.dataset.prerendered === 'true';

/** Same order as the detector (stored choice, then browser), read before init caches anything. */
const readPreferredLanguage = (): string | undefined => {
  try {
    const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (stored) return stored;
  } catch {
    // Storage unavailable: fall back to the browser language.
  }
  return navigator.languages?.[0] ?? navigator.language;
};

const preferredLanguage = isPrerenderedPage ? readPreferredLanguage() : undefined;

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      es: { translation: es },
      en: { translation: en },
    },
    // On the server and while hydrating a prerendered page, render the same language
    // as the HTML so React can reuse it; the visitor's language is applied right after.
    lng: !isBrowser || isPrerenderedPage ? PRERENDER_LANGUAGE : undefined,
    fallbackLng: 'es',
    load: 'languageOnly',
    supportedLngs: ['es', 'en'],
    nonExplicitSupportedLngs: true,
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
    },
    interpolation: {
      escapeValue: false,
    },
  });

/** Switches a prerendered page to the visitor's language once hydration has finished. */
export const applyPreferredLanguage = () => {
  if (!preferredLanguage) return;
  const { languageUtils } = i18n.services;
  const best = languageUtils.getBestMatchFromCodes([preferredLanguage]);
  // 'en-US' -> 'en': only language codes exist in this site.
  const language = best ? languageUtils.getLanguagePartFromCode(best) : undefined;
  if (language && language !== i18n.resolvedLanguage) void i18n.changeLanguage(language);
};

export default i18n;
