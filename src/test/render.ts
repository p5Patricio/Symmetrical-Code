import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import type { AstroComponentFactory } from 'astro/runtime/server/index.js';

const container = AstroContainer.create({ astroConfig: { site: 'https://www.symmetricalcode.com' } });

/** The HTML the server writes for a component. */
export const htmlOf = async (component: unknown, props: Record<string, unknown> = {}): Promise<string> =>
  (await container).renderToString(component as AstroComponentFactory, { props });

/** Puts a component in the test page. Its scripts do not run: tests start them by hand. */
export async function render(component: unknown, props?: Record<string, unknown>): Promise<HTMLElement> {
  document.body.innerHTML = await htmlOf(component, props);
  return document.body;
}

/** Decides what every media query answers. */
export const answerMedia = (answer: (query: string) => boolean) =>
  vi.mocked(window.matchMedia).mockImplementation(
    (query) =>
      ({
        matches: answer(query),
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }) as unknown as MediaQueryList,
  );
