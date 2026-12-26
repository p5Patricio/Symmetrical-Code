/// <reference types="vitest/config" />
import { getViteConfig } from 'astro/config';

export default getViteConfig({
  test: {
    globals: true,
    environment: './src/test/environment.ts',
    setupFiles: ['./src/test/setup.ts'],
  },
});
