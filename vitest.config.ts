import {defineConfig} from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    include: ['packages/*/test/**/*.test.{ts,tsx}', 'gallery/test/**/*.test.{ts,tsx}', 'scripts/*.test.ts'],
  },
});
