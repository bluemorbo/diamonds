import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative URLs, so the site works from any folder on a static host.
  base: './',
  test: {
    include: ['tests/**/*.test.{ts,tsx}'],
    environment: 'jsdom',
    setupFiles: ['tests/ui/setup.ts'],
  },
});
