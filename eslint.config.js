// Formatting is Prettier's, so its rules are off here.
import prettier from 'eslint-config-prettier';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/node_modules/**',
      'coverage/**',
      '.stryker-tmp/**',
      'reports/**',
      'site/**',
      '.venv-docs/**',
    ],
  },
  ...tseslint.configs.recommended,
  prettier,
);
