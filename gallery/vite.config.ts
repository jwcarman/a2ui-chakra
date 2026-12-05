import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/a2ui-chakra/gallery/',
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        strictExecutionOrder: true,
        // One chunk per large dependency, so no single file is huge and the libraries cache separately from the gallery.
        codeSplitting: {
          includeDependenciesRecursively: false,
          groups: [
            {name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/},
            {name: 'chakra', test: /node_modules[\\/](@chakra-ui|@ark-ui|@zag-js|@emotion|@pandacss)[\\/]/},
            {name: 'recharts', test: /node_modules[\\/]recharts[\\/]/},
            {
              name: 'chart-deps',
              test: /node_modules[\\/](d3-[^\\/]+|victory-vendor|es-toolkit|immer|redux|@reduxjs|reselect)[\\/]/,
            },
            {name: 'a2ui', test: /node_modules[\\/]@a2ui[\\/]/},
            {name: 'a2ui-deps', test: /node_modules[\\/](zod|markdown-it|@preact|[^\\/]*markdown[^\\/]*)[\\/]/},
            {name: 'icons', test: /node_modules[\\/]react-icons[\\/]/},
          ],
        },
      },
    },
  },
});
