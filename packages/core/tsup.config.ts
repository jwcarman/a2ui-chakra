import {defineConfig} from 'tsup';

export default defineConfig({
  entry: {index: 'src/index.ts', 'catalog/index': 'src/catalog/index.ts', testing: 'src/testing.tsx'},
  format: ['esm'],
  dts: true,
  clean: true,
  sourcemap: true,
  external: [
    'react',
    'react-dom',
    '@a2ui/react',
    '@a2ui/web_core',
    '@chakra-ui/react',
    '@emotion/react',
    'react-icons',
    'zod',
    '@a2ui/markdown-it',
    '@testing-library/react',
  ],
});
