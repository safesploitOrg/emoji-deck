import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.js'],
    coverage: {
      provider: 'v8',
      include: ['public/assets/js/{clipboard,renderer,search,site-paths,url-state}.js'],
      thresholds: { statements: 85, lines: 85, functions: 85, branches: 80 },
    },
  },
});
