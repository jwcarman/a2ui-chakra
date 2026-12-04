# a2ui-chakra

A [Chakra UI](https://chakra-ui.com) renderer for [A2UI](https://a2ui.org) v1.0. Any A2UI agent can drive a
Chakra-styled interface with no agent-side changes: the core renders the complete v1.0 basic catalog, and optional
collections add layout, charts, data, status, content, forms and navigation components.

| Package | What it is |
|---|---|
| `@jwcarman/a2ui-chakra` | Core: the 18 basic components, `A2uiChakraProvider`, `createA2uiSystem`, `createChakraCatalog`, `defineCatalog`, and the opt-in `layout` collection (Grid) |
| `@jwcarman/a2ui-chakra-data` | Collection: Stat, Insight, DataTable |
| `@jwcarman/a2ui-chakra-charts` | Collection: Chart (bar, donut), LineChart, AreaChart, Sparkline, BarList, BarSegment, ScatterChart, RadarChart |
| `@jwcarman/a2ui-chakra-status` | Collection: Badge, Progress, Steps, Timeline, EmptyState, Alert |
| `@jwcarman/a2ui-chakra-content` | Collection: Avatar, Blockquote, CodeBlock, Link, DataList, QrCode |
| `@jwcarman/a2ui-chakra-forms` | Collection: Switch, Select, NumberInput, PinInput, SegmentedControl, RatingGroup, TagsInput, Fieldset |
| `@jwcarman/a2ui-chakra-navigation` | Collection: Accordion, Breadcrumb, Pagination, Menu, Drawer |

Live gallery: <https://jwcarman.github.io/a2ui-chakra/>

## Quick start

Core only, which draws the stock basic catalog, so any agent that speaks it works unchanged.

```sh
npm install @jwcarman/a2ui-chakra @a2ui/react @a2ui/web_core @chakra-ui/react @emotion/react react-icons zod
```

```tsx
import {MessageProcessor} from '@a2ui/web_core/v1_0';
import {A2uiSurface} from '@a2ui/react';
import type {ReactCatalogComponent} from '@a2ui/react';
import {A2uiChakraProvider, createChakraCatalog} from '@jwcarman/a2ui-chakra';

const onAction = (action: unknown) => { /* send the user's action back to the agent */ };
const processor = new MessageProcessor<ReactCatalogComponent>([createChakraCatalog()], onAction);

<A2uiChakraProvider accent="teal">
  {Array.from(processor.model.surfacesMap.values()).map(surface => (
    <A2uiSurface key={surface.id} surface={surface} />
  ))}
</A2uiChakraProvider>
```

Feed agent messages to `processor.processMessages(...)`; each surface it creates appears in
`processor.model.surfacesMap`. Mount `A2uiChakraProvider` once, above every surface. It mounts its own
`ChakraProvider`, so an app that already has a Chakra setup should pass its own system with `system={theirSystem}`.
Light and dark mode are the app's concern (Chakra's color mode, e.g. via next-themes, as the gallery does); the components
follow Chakra's semantic tokens.

Text is Markdown, rendered by an app-supplied renderer exactly as with the stock catalog: wrap the surface in
`MarkdownContext.Provider` from `@a2ui/react` (for example with `renderMarkdown` from `@a2ui/markdown-it`).

## Adding collections

An A2UI surface draws from exactly one catalog, so "basic + charts + data" must be one catalog with one id. Your
app names it and lists the collections; the browser and the agent server build it from the same definition, so they
cannot drift.

```ts
// catalog.ts: shared by the browser and the agent server (React-free)
import {defineCatalog} from '@jwcarman/a2ui-chakra/catalog';
import {charts} from '@jwcarman/a2ui-chakra-charts/catalog';
import {data} from '@jwcarman/a2ui-chakra-data/catalog';

export const myCatalog = defineCatalog({id: 'https://myapp.example/catalog/v1', collections: [charts, data]});
```

Agent server (imports only `./catalog` entry points, never React). `@a2ui/agent` is the A2UI agent SDK:

```ts
import {A2uiGenerator, CatalogConfig} from '@a2ui/agent';

new A2uiGenerator([new CatalogConfig(myCatalog.catalog)]);
myCatalog.validate(components, dataModel);   // every collection's row-shape check, returns problem strings
```

Browser:

```ts
import {createChakraCatalog} from '@jwcarman/a2ui-chakra';
import {chartsUi} from '@jwcarman/a2ui-chakra-charts';
import {dataUi} from '@jwcarman/a2ui-chakra-data';

const processor = new MessageProcessor([createChakraCatalog(myCatalog, [dataUi, chartsUi])], onAction);
```

Core ships one collection of its own, `layout` (Grid: like items in even columns that fit the container). It is
opt-in like the others: `layout` from `@jwcarman/a2ui-chakra/catalog`, `layoutUi` from `@jwcarman/a2ui-chakra`.

`createChakraCatalog` pairs each collection component with its implementation and throws if one is missing.
`defineCatalog` throws, naming both, if two collections define the same component or one redefines a basic component.

## Theming

Theming is Chakra theming. Components use only semantic tokens, the inherited `colorPalette` and theme context.

```tsx
const mySystem = createA2uiSystem({theme: {tokens: {fonts: {body: {value: 'Inter, sans-serif'}}}}});

<A2uiChakraProvider accent="teal" system={mySystem} locale="en-GB" currency="GBP" chartColors={CHART_COLORS} icons={ICONS}>
```

- `accent`: the Chakra palette behind primary buttons, selected tabs and focus rings.
- `system`: your own Chakra system. `createA2uiSystem(overrides)` is Chakra's `defaultConfig` plus your overrides.
- `locale` / `currency`: number formatting goes through `Intl.NumberFormat` (default: the browser locale, `USD`).
  The `int`, `currency`, `pct` and `decimal1` format names are unchanged; `pct` always takes a fraction.
- `chartColors`: series colors, as Chakra color tokens.
- Keep `icons` and `chartColors` stable references (module constants or `useMemo`). Inline literals are new objects on
  every render and re-create the theme each time.

**Keep Chakra's CSS reset (preflight) on.** Chakra components set a border width and rely on the reset for
`border-style`; without it every border disappears. `createA2uiSystem` keeps `preflight: true`; do not turn it off.

## Icons

The agent's icon vocabulary is the basic catalog's fixed list of Icon names (`home`, `search`, `star`, ...). It does
not change, so the agent never needs to know which library draws them. Your app swaps the drawing through `icons`: a
partial map from those names, plus `fallback` for unknown names, to any React component. Anything you do not supply
uses the built-in [Lucide](https://lucide.dev) set via `react-icons`.

```tsx
import {LuStar} from 'react-icons/lu';

const ICONS = {star: LuStar, fallback: MyDotIcon};   // module constant: keep the reference stable

<A2uiChakraProvider icons={ICONS}>...</A2uiChakraProvider>
```

## Adding a collection

1. Create `packages/<name>` with `src/catalog/` (zod component APIs with model-facing `.describe()` text,
   `instructions` for the model, an optional `validate`) exported as a `Collection`, and `src/index.ts` with the
   Chakra implementations exported as a `CollectionUi` (`{name, implementations}`, matched by name).
   Expose them as the `.` and `./catalog` entry points.
2. Add sample A2UI messages for each component to the gallery; they double as test fixtures.
3. Add the package to the root `workspaces` list (after the core, before the gallery) and to `release.yml`'s publish steps.

## Development

```sh
npm ci
npm run build      # first: tests and the gallery import the built packages
npm run typecheck
npm run lint
npm test
```

## Credits and license

Seeded from `packages/a2ui-chakra` in [`jwcarman/a2ui-agent`](https://github.com/jwcarman/a2ui-agent) (commit
`a678bec`), which rendered the A2UI v1.0 basic catalog plus data components with Chakra. History was not carried over.

Licensed under the Apache License 2.0. See [LICENSE](LICENSE).

Copyright 2026 James Carman
