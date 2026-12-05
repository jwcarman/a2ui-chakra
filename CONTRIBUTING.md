# Contributing to a2ui-chakra

Thanks for your interest in contributing! Pull requests, issues, and feedback are all welcome.

## How to Contribute

### Reporting Bugs

If you find a bug, please open an issue and include:
- A clear description of the problem
- The A2UI messages (components and data model) that show it, trimmed to the smallest set that still does. The
  [gallery](https://jwcarman.github.io/a2ui-chakra/gallery/)'s paste panel is a quick way to check them
- Expected vs actual behavior
- The a2ui-chakra version (and a2ui-chakra-charts, for a chart), React, Chakra UI and `@a2ui/react` versions, and the
  provider's locale if numbers, money, dates or phone numbers are involved

### Requesting Features

Before opening a feature request, check whether one already exists. If not, open a new issue and include:
- A description of the proposed feature
- Why it would be useful
- Any relevant use cases or example components

### Submitting a Pull Request

1. **Fork** the repository and create a new branch from `main`
2. Make your changes, with tests
3. Run the checks:
   ```bash
   npm ci
   npm run build      # first: tests and the gallery import the built packages
   npm run typecheck
   npm run lint
   npm run format:check   # npm run format fixes it
   npm test
   ```
4. If you added or changed a component, add or update its gallery samples (`packages/*/samples/`) and regenerate the
   component docs pages (see [Docs](#docs))
5. Open a pull request and describe your changes

For larger changes, please open an issue first to discuss the approach.

## Testing

Tests run with Vitest, from the repository root:

```bash
npm test
npm run test:coverage
npm run mutation       # Stryker mutation testing; slow
```

New features need tests for their core logic. A component's catalog schema, its validators and what it renders are all
tested; a change to what a component accepts or refuses needs tests for both sides.

## Docs

The docs site is MkDocs Material, in `docs/` and `mkdocs.yml`:

```bash
python3 -m venv .venv-docs && .venv-docs/bin/pip install --require-hashes -r docs/requirements.txt
.venv-docs/bin/mkdocs serve
```

The component pages in `docs/components/` are generated from the catalog; after changing a component, rewrite them with
`npx vitest run scripts/docs-pages.test.ts -u`. Run the gallery with `npm run dev -w gallery`.

## Code Style and Conventions

- **TypeScript, strict**: `npm run typecheck` must pass with no errors
- **Formatting is Prettier's**: run `npm run format`; CI checks it with `npm run format:check`
- **No suppressions**: no `@ts-ignore`, `@ts-expect-error` or `eslint-disable`; fix the underlying issue instead
- **No star imports**: no `import * as`; import each name you use
- **The catalog stays React-free**: `packages/core/src/catalog` must not import from `src/chakra` (a test enforces it),
  so a server can load the catalog without React
- **Agent input stays untrusted**: components, props and data come from an agent. Treat text as plain text, and only
  follow links with a safe scheme
- **Docs**: a change to the public API or behavior updates the docs in `docs/`, the catalog's descriptions, and the
  `## Unreleased` section of `CHANGELOG.md`

### Commit Messages

Write a short, imperative summary of what changed, e.g.:
- `Add MoneyInput`
- `Keep a tel field's number valid after blur`

## Community Standards

We strive to foster a welcoming and respectful community. By participating, you agree to abide by our
[Code of Conduct](CODE_OF_CONDUCT.md).

## License

By contributing to this project, you agree that your contributions will be licensed under the Apache License 2.0.
