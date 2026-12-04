# @jwcarman/a2ui-chakra

A Chakra UI renderer for A2UI v1.0. The Chakra catalog: one set of components that share the same rules, in seven
families (layout, text, inputs, overlays, navigation, status, data), plus the stock A2UI basic catalog, which renders
through adapters onto the same components.

```sh
npm install @jwcarman/a2ui-chakra @a2ui/react @a2ui/web_core @chakra-ui/react @emotion/react react-icons zod
```

```tsx
import {MessageProcessor} from '@a2ui/web_core/v1_0';
import {A2uiSurface} from '@a2ui/react';
import {defineChakraCatalog} from '@jwcarman/a2ui-chakra/catalog';
import {A2uiChakraProvider, createBasicCatalog, createChakraCatalog} from '@jwcarman/a2ui-chakra';

const catalogDef = defineChakraCatalog({id: 'https://myapp.example/catalog/v1'}); // shared with the agent server
const processor = new MessageProcessor([createChakraCatalog(catalogDef), createBasicCatalog()], onAction);

<A2uiChakraProvider accent="teal"><A2uiSurface surface={surface} /></A2uiChakraProvider>
```

Entry points:

- `@jwcarman/a2ui-chakra`: `A2uiChakraProvider`, `createA2uiSystem`, `createChakraCatalog`, `createBasicCatalog`, `useA2uiTheme`, `useFormatter`, `LUCIDE_ICONS`, and the shells extensions build on (`InputShell`, `ContainerShell`, `useInputValue`, `readList`, `paletteFor`).
- `@jwcarman/a2ui-chakra/catalog` (React-free, for agent servers): `defineChakraCatalog`, `BASIC_CATALOG_ID`, the shared enums and `listOf`, and the `Collection` types.
- `@jwcarman/a2ui-chakra/testing`: render helpers and `checkRules` for tests (needs `@testing-library/react` and `@a2ui/markdown-it`, both optional peers).

Theming, icons, charts and the full guide: <https://github.com/jwcarman/a2ui-chakra#readme>
