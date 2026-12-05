import {defineConfig} from 'tsup';

export default defineConfig({
  entry: {index: 'src/index.ts', 'catalog/index': 'src/catalog/index.ts'},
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
    '@chakra-ui/charts',
    'recharts',
    'zod',
    '@jwcarman/a2ui-chakra',
  ],
});
