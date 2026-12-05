<p align="center">
  <a href="https://jwcarman.github.io/a2ui-chakra/">
    <img src="https://jwcarman.github.io/a2ui-chakra/assets/favicon.svg" alt="a2ui-chakra logo" width="160">
  </a>
</p>

# a2ui-chakra

[![CI](https://github.com/jwcarman/a2ui-chakra/actions/workflows/ci.yml/badge.svg)](https://github.com/jwcarman/a2ui-chakra/actions/workflows/ci.yml)
[![npm @jwcarman/a2ui-chakra](https://img.shields.io/npm/v/@jwcarman/a2ui-chakra?label=%40jwcarman%2Fa2ui-chakra)](https://www.npmjs.com/package/@jwcarman/a2ui-chakra)
[![npm @jwcarman/a2ui-chakra-charts](https://img.shields.io/npm/v/@jwcarman/a2ui-chakra-charts?label=%40jwcarman%2Fa2ui-chakra-charts)](https://www.npmjs.com/package/@jwcarman/a2ui-chakra-charts)
[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)
[![Docs](https://img.shields.io/badge/docs-site-blue)](https://jwcarman.github.io/a2ui-chakra/)
[![Gallery](https://img.shields.io/badge/gallery-live-teal)](https://jwcarman.github.io/a2ui-chakra/gallery/)
[![CodeQL](https://github.com/jwcarman/a2ui-chakra/actions/workflows/codeql.yml/badge.svg)](https://github.com/jwcarman/a2ui-chakra/actions/workflows/codeql.yml)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/jwcarman/a2ui-chakra/badge)](https://scorecard.dev/viewer/?uri=github.com/jwcarman/a2ui-chakra)

[![Maintainability Rating](https://sonarcloud.io/api/project_badges/measure?project=jwcarman_a2ui-chakra&metric=sqale_rating)](https://sonarcloud.io/summary/new_code?id=jwcarman_a2ui-chakra)
[![Reliability Rating](https://sonarcloud.io/api/project_badges/measure?project=jwcarman_a2ui-chakra&metric=reliability_rating)](https://sonarcloud.io/summary/new_code?id=jwcarman_a2ui-chakra)
[![Security Rating](https://sonarcloud.io/api/project_badges/measure?project=jwcarman_a2ui-chakra&metric=security_rating)](https://sonarcloud.io/summary/new_code?id=jwcarman_a2ui-chakra)
[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=jwcarman_a2ui-chakra&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=jwcarman_a2ui-chakra)
[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=jwcarman_a2ui-chakra&metric=coverage)](https://sonarcloud.io/summary/new_code?id=jwcarman_a2ui-chakra)

A [Chakra UI](https://chakra-ui.com) renderer for [A2UI](https://a2ui.org) v1.0. One Chakra catalog whose components
follow one set of rules (the same prop names, tones, sizes, number formats and data binding everywhere), plus the
stock A2UI basic catalog, which still renders through adapters onto the same Chakra components.

**Documentation:** <https://jwcarman.github.io/a2ui-chakra/> · **Live gallery:** <https://jwcarman.github.io/a2ui-chakra/gallery/>

| Package | What it is |
|---|---|
| `@jwcarman/a2ui-chakra` | The Chakra catalog (layout, text, inputs, overlays, navigation, status and data families) and its providers |
| `@jwcarman/a2ui-chakra-charts` | The charts extension (the only part that needs Recharts) |

## Quick start

```sh
npm install @jwcarman/a2ui-chakra @a2ui/react @a2ui/web_core @chakra-ui/react @emotion/react react-icons zod
```

Define the catalog once, in a React-free module that the browser and the agent server share, so they cannot drift:

```ts
// catalog.ts
import {defineChakraCatalog} from '@jwcarman/a2ui-chakra/catalog';

export const catalogDef = defineChakraCatalog({id: 'https://myapp.example/catalog/v1'});
```

Render the agent's surfaces in the browser:

```tsx
import {MessageProcessor} from '@a2ui/web_core/v1_0';
import {A2uiSurface} from '@a2ui/react';
import type {ReactCatalogComponent} from '@a2ui/react';
import {A2uiChakraProvider, createChakraCatalog} from '@jwcarman/a2ui-chakra';
import {catalogDef} from './catalog';

const onAction = (action: unknown) => { /* send the user's action back to the agent */ };
const processor = new MessageProcessor<ReactCatalogComponent>([createChakraCatalog(catalogDef)], onAction);

<A2uiChakraProvider accent="teal">
  {Array.from(processor.model.surfacesMap.values()).map(surface => (
    <A2uiSurface key={surface.id} surface={surface} />
  ))}
</A2uiChakraProvider>
```

Feed agent messages to `processor.processMessages(...)`. On the agent server, give the model the same catalog:

```ts
import {A2uiGenerator, CatalogConfig} from '@a2ui/agent';

new A2uiGenerator([new CatalogConfig(catalogDef.catalog)]);
```

Next: [providers and theming](https://jwcarman.github.io/a2ui-chakra/guides/providers/),
[the components](https://jwcarman.github.io/a2ui-chakra/components/layout/),
[forms and validation](https://jwcarman.github.io/a2ui-chakra/guides/forms/),
[charts](https://jwcarman.github.io/a2ui-chakra/components/charts/) and
[extending the catalog](https://jwcarman.github.io/a2ui-chakra/guides/extending/).

## Development

```sh
npm ci
npm run build      # first: tests and the gallery import the built packages
npm run typecheck
npm run lint
npm run format:check   # npm run format fixes it
npm test
npm run dev -w gallery
```

The docs site is MkDocs Material, in `docs/` and `mkdocs.yml`:

```sh
python3 -m venv .venv-docs && .venv-docs/bin/pip install --require-hashes -r docs/requirements.txt
.venv-docs/bin/mkdocs serve
```

The component pages in `docs/components/` are generated from the catalog; after changing a component, rewrite them with
`npx vitest run scripts/docs-pages.test.ts -u`.

See the [changelog](CHANGELOG.md) for what changed in each release. To contribute, see [CONTRIBUTING.md](CONTRIBUTING.md);
to report a security issue, see [SECURITY.md](SECURITY.md).

## Credits and license

Seeded from `packages/a2ui-chakra` in [`jwcarman/a2ui-agent`](https://github.com/jwcarman/a2ui-agent) (commit
`a678bec`), which rendered the A2UI v1.0 basic catalog plus data components with Chakra. History was not carried over.

Licensed under the Apache License 2.0. See [LICENSE](LICENSE).

Copyright 2026 James Carman
