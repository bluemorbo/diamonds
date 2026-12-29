import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative URLs, so the site works from any folder on a static host.
  base: './',
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    environment: 'jsdom',
  },
});
