import { builtinEnvironments, type Environment } from 'vitest/runtime';

/** A browser-like page (jsdom) where Astro components are still compiled for the server. */
export default { ...builtinEnvironments.jsdom, name: 'jsdom-astro', viteEnvironment: 'ssr' } satisfies Environment;
