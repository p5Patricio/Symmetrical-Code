import { expect, it } from 'vitest';
import en from '../i18n/locales/en.json';
import es from '../i18n/locales/es.json';

const keys = (value: unknown, path = ''): string[] =>
  value && typeof value === 'object'
    ? Object.entries(value).flatMap(([k, v]) => keys(v, `${path}.${k}`))
    : [path];

it('has the same keys in Spanish and English', () => {
  expect(keys(es).sort()).toEqual(keys(en).sort());
});
