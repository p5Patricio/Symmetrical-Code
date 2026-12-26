import { inlineScripts } from '../layouts/inlineScripts';

/** Runs the script of the home pages in a pretend visit and returns where it sends the visitor. */
const visit = ({ stored = null as string | null, page = 'es', referrer = '', type = 'navigate', hash = '' }) => {
  const replace = vi.fn();
  new Function('localStorage', 'performance', 'document', 'location', inlineScripts.language)(
    { getItem: () => stored },
    { getEntriesByType: () => [{ type }] },
    { documentElement: { lang: page }, referrer },
    { origin: 'https://www.symmetricalcode.com', hash, replace },
  );
  return replace.mock.calls[0]?.[0];
};

describe('language of the home page', () => {
  it('leaves new visitors where they arrived', () => {
    expect(visit({})).toBeUndefined();
    expect(visit({ page: 'en' })).toBeUndefined();
  });

  it('takes returning visitors to the language they chose', () => {
    expect(visit({ stored: 'en' })).toBe('/en');
    expect(visit({ stored: 'es', page: 'en', hash: '#team' })).toBe('/#team');
    expect(visit({ stored: 'es' })).toBeUndefined();
  });

  it('never moves someone who comes from another page of the site or goes back', () => {
    expect(visit({ stored: 'en', referrer: 'https://www.symmetricalcode.com/en' })).toBeUndefined();
    expect(visit({ stored: 'en', type: 'back_forward' })).toBeUndefined();
    expect(visit({ stored: 'en', type: 'reload' })).toBeUndefined();
  });

  it('ignores anything else in the storage', () => {
    expect(visit({ stored: '//evil.example' })).toBeUndefined();
  });
});
