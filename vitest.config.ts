import {defineConfig} from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    include: ['packages/*/test/**/*.test.{ts,tsx}', 'gallery/test/**/*.test.{ts,tsx}', 'scripts/*.test.ts'],
    coverage: {
      provider: 'v8',
      // lcov feeds SonarCloud; text-summary is the one-line view in the CI log.
      reporter: ['lcov', 'text-summary'],
      include: ['packages/*/src/**/*.{ts,tsx}', 'gallery/src/**/*.{ts,tsx}'],
    },
  },
});
