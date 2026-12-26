import { afterEach, describe, expect, it, vi } from 'vitest';

/** Loads a fresh copy of the i18n module as a prerendered page would. */
const loadOnPrerenderedPage = async (storedLanguage: string | null) => {
  vi.resetModules();
  const root = document.createElement('div');
  root.id = 'root';
  root.dataset.prerendered = 'true';
  document.body.appendChild(root);
  localStorage.clear();
  if (storedLanguage) localStorage.setItem('i18nextLng', storedLanguage);
  return import('../i18n/index');
};

describe('i18n on prerendered pages', () => {
  afterEach(() => {
    document.getElementById('root')?.remove();
    localStorage.clear();
  });

  it('starts in Spanish to match the prerendered HTML, then applies an English preference', async () => {
    const { default: i18n, applyPreferredLanguage } = await loadOnPrerenderedPage('en');
    expect(i18n.language).toBe('es');

    applyPreferredLanguage();

    expect(i18n.language).toBe('en');
    expect(localStorage.getItem('i18nextLng')).toBe('en');
  });

  it('maps a regional browser language such as en-US to en', async () => {
    const { default: i18n, applyPreferredLanguage } = await loadOnPrerenderedPage('en-US');

    applyPreferredLanguage();

    expect(i18n.language).toBe('en');
    expect(localStorage.getItem('i18nextLng')).toBe('en');
  });

  it('stays in Spanish for a Mexican Spanish visitor', async () => {
    const { default: i18n, applyPreferredLanguage } = await loadOnPrerenderedPage('es-MX');

    applyPreferredLanguage();

    expect(i18n.resolvedLanguage).toBe('es');
  });
});
