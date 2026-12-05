# @jwcarman/a2ui-chakra

[![CI](https://github.com/jwcarman/a2ui-chakra/actions/workflows/ci.yml/badge.svg)](https://github.com/jwcarman/a2ui-chakra/actions/workflows/ci.yml)
[![npm @jwcarman/a2ui-chakra](https://img.shields.io/npm/v/@jwcarman/a2ui-chakra?label=%40jwcarman%2Fa2ui-chakra)](https://www.npmjs.com/package/@jwcarman/a2ui-chakra)
[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)
[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=jwcarman_a2ui-chakra&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=jwcarman_a2ui-chakra)

A Chakra UI renderer for A2UI v1.0. The Chakra catalog: one set of components that share the same rules, in seven
families (layout, text, inputs, overlays, navigation, status, data), plus the stock A2UI basic catalog, which renders
through adapters onto the same components.

```sh
npm install @jwcarman/a2ui-chakra @a2ui/react @a2ui/web_core @chakra-ui/react @emotion/react react-icons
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

- `@jwcarman/a2ui-chakra`: `A2uiChakraProvider`, `A2uiFormProvider`, `createA2uiSystem`, `createChakraCatalog`, `createBasicCatalog`, `useA2uiTheme`, `useFormatter`, `LUCIDE_ICONS`, and the building blocks extensions use (`InputShell`, `useInputValue`, `useDisabled`, `ContainerShell`, `useCloseOverlay`, `useComponentNode`, `useBoundPath`, `useSendItemAction`, `useHostedField`, `readList`, `paletteFor`, `keyed`, `toText`, `axisLabel`).
- `@jwcarman/a2ui-chakra/catalog` (React-free, for agent servers): `defineChakraCatalog`, `FAMILIES`, `ALL_FAMILIES`, `CONVENTIONS`, `BASIC_CATALOG_ID`, `rowsAt`, the `Collection` types, and the extension-author API below.
- `@jwcarman/a2ui-chakra/testing`: render helpers and `checkRules` for tests (needs `@testing-library/react` and `@a2ui/markdown-it`, both optional peers).

Writing an extension component (as `@jwcarman/a2ui-chakra-charts` does) that follows the catalog rules, from
`@jwcarman/a2ui-chakra/catalog`:

- `TONE`, `SIZE`, `FORMAT`, `ORIENTATION`: the shared enums. Use them as they are (`TONE.optional().describe(...)`);
  a fresh `z.enum` with the same values fails the rules check.
- `listOf(item)`: every `items`, `options` or `data` prop, a literal array or a `{"@path"}` binding.
- `COMMON` (spread it last into every schema's shape) and `WEIGHT`: the shared optional `weight`.
- `defineInput(name, value, extra, describe)` and `defineContainer(name, extra, describe)`: an input or a container
  with the shared props, in the catalog's order.

Prop order is API, because an agent may call a component positionally: required props first, optional props after,
`weight` last. Run `checkRules(apis)` from `./testing` (`checkRules(apis, {charts: true})` for charts) in a test; it
returns one message per broken rule.

Money, phone, email and URL: the format follows the stored shape (a plain number is `currency`, `{minorUnits, currency}`
is `money`); `MoneyInput` edits `{minorUnits, currency}`; TextField takes `type: "tel" | "email" | "url"` with built-in
checks; the provider takes `currencyDigits`, `phone` and `messages`. The helpers `formatMoney`, `parseAmount`, `isMoney`,
`digitsOf`, `toE164`, `phoneDisplay`, `isEmail`, `isWebUrl` and `ValueCell` are exported from `@jwcarman/a2ui-chakra`.

Dates and times: `defineChakraCatalog({dateTime: "instant"})` makes a DateTimeInput's date and time a UTC instant
(`"2026-11-30T14:30:00.000Z"`), shown and typed in the provider's `timeZone` (default the browser's).

Theming, icons, charts and the full guide, on the docs site: <https://jwcarman.github.io/a2ui-chakra/>
