# a2ui-chakra: a Chakra UI renderer for A2UI — design

Date: 2026-12-03
Status: approved for 0.1; **superseded in part for 0.2** by
[the Chakra catalog design](superpowers/specs/2026-12-04-chakra-catalog-design.md): the library is now one Chakra
catalog (core) plus the charts extension, the basic catalog renders through adapters onto the Chakra components, and
the data, status, content, forms and navigation collection packages are retired. The packaging, catalog-id and quick
start sections below describe 0.2; the rest is the 0.1 record.

Calls marked *(my call)* were made by Claude, not decided by James; check those while reading.

## Intent and the why

James likes A2UI and loves Chakra UI. The A2UI ecosystem already has renderers that draw the standard
components with a particular design system (generative-mui for Material UI; easyops' a2ui-sdk for
Radix + Tailwind; a Material 3 React renderer), and people can try them side by side. There is no Chakra one.

Build that: a public, reusable library that draws A2UI screens with Chakra UI, so that

- any A2UI agent can drive a Chakra-styled UI with no agent-side changes, and
- James (or anyone) can drop it into a new project and be productive quickly.

James intends to **grow the library over time**: a core, plus collections of extra components added as needs
arise. Charts are a collection, not core.

It is seeded from code that already works: `packages/a2ui-chakra` in the Acme Analyst app
(`jwcarman/a2ui-agent`), which renders the A2UI v1.0 basic catalog plus eleven data components with Chakra.

## Goals

1. **Core: a complete, faithful Chakra renderer for the A2UI v1.0 basic catalog** (all 18 components: Row,
   Column, List, Card, Divider, Tabs, Modal, Text, Image, Icon, Video, AudioPlayer, Button, TextField, CheckBox,
   ChoicePicker, Slider, DateTimeInput), under the basic catalog's own catalog id, so it works with any agent that
   speaks the basic catalog. Measured against the official
   [v1.0 basic catalog implementation guide](https://a2ui.org/specification/v1.0-basic-catalog-implementation-guide/).
   *(2026-12-04: a starting point, not a contract; see the first anti-goal. Core also ships the opt-in `layout`
   collection.)*
2. **Collections**: opt-in sets of extra components, each its own npm package, that an app combines with the core
   into its own catalog. The first two come from the Acme code:
   - **charts**: Chart (bar, donut), LineChart, AreaChart, Sparkline, BarList, BarSegment, ScatterChart, RadarChart.
   - **data** *(my call to split it from charts)*: Stat, Insight, DataTable — useful without any chart dependency.
   Adding a new collection later is a repeatable recipe (see "Adding a collection").
3. **A gallery site** where anyone can tinker: every component rendered from real A2UI messages, an accent
   palette picker, light/dark toggle, and a panel to paste A2UI JSON and see it rendered.
4. **Quick start in a new project**: one install, one provider, one catalog registration in the browser; one
   catalog definition shared with the agent server.
5. **Theming is Chakra theming**: semantic tokens only, accent via `colorPalette`, chart colors configurable,
   bring-your-own Chakra system.
6. Public repo `github.com/jwcarman/a2ui-chakra`, packages published to npm under `@jwcarman`, with CI, tests,
   and a release flow.

## Non-goals

- An agent, server, or LLM integration. The library is the browser renderer plus the catalog definitions an agent
  reads; how an agent produces messages is the app's business.
- Migrating Acme Analyst onto the published packages. A follow-up in `a2ui-agent` once v0.1 is out.
- Other A2UI protocol versions (v0.8 / v0.9). v1.0 only, matching `@a2ui/react` / `@a2ui/web_core`.
- Non-React targets.
- Library-owned, hosted catalog ids for combinations of collections (see "Catalog ids").
- Getting listed on the official A2UI renderers page (nice later, not v0.1).
- New collections beyond charts and data in v0.1.

## Anti-goals (would be a failure even if it works)

- **Treating the basic catalog as a contract** *(revised 2026-12-04)*. The A2UI basic catalog is a starter set,
  not a standard. Today the core renders it faithfully, but a component may be restructured or replaced where a
  Chakra-shaped design is more useful. What stays A2UI's is the protocol: data binding, actions, `checks`, dynamic
  values, functions and the message format. Pre-1.0, such a change is a minor-version break noted in the changelog.
- **Acme leaking in.** No SQL wording, no `{"@result":...}` references, no analytics-app assumptions in
  model-facing descriptions, no hard-coded `$`, no Acme fonts/palette.
- **Fighting Chakra.** Styling a Chakra theme cannot override (hard-coded colors, px fonts).
- **A heavy core.** Someone who only wants the basic catalog never installs Recharts or `@chakra-ui/charts`.
- **Collections that can't be combined freely.** Any subset of collections must compose into one catalog.

## Constraints

- Protocol: A2UI v1.0 via `@a2ui/react` and `@a2ui/web_core` (current npm: 0.17.0; Acme is on 0.16.1 — start on
  the latest).
- Chakra UI v3 (`@chakra-ui/react` ^3), Emotion, React 18 or 19.
- Icons: the basic catalog names icons from a fixed list (Material names); they map to Lucide via `react-icons`.
- Chakra's CSS reset (preflight) must stay on: its components rely on it for `border-style`. Document it.
- James's global rules apply to the new repo: no warning suppression, no star imports.
- License: Apache-2.0, the same as A2UI *(my call)*.

## Approaches (decided)

1. **New public repo, seeded from `packages/a2ui-chakra`** — **picked by James.** Own identity, README,
   gallery, tests and releases; Acme becomes an ordinary consumer. Cost: moving the code and keeping two repos
   in step briefly.
2. Keep it in `a2ui-agent` and publish from there. Least work, but the renderer lives in an analytics demo.
   Rejected.
3. Contribute to the official A2UI repo. Design-system renderers are community-maintained elsewhere, and it
   would tie releases to theirs. Rejected.

Within approach 1, packaging *(my call)*: **one repo, one npm package per collection** (npm workspaces), rather
than one package with a subpath per collection. Each collection carries only its own dependencies, and growing
the library means adding a package. Cost: more packages to release, handled by releasing them together.

## The design

### Packages

| Package | Contents | Dependencies (peer) |
|---|---|---|
| `@jwcarman/a2ui-chakra` | Core: the Chakra catalog (every family), the basic catalog's adapters, `A2uiChakraProvider`, `createA2uiSystem`, theme hooks, `defineChakraCatalog()` / `createChakraCatalog()` / `createBasicCatalog()` (below), formatting helpers extensions share | React, Chakra, Emotion, `@a2ui/react`, `@a2ui/web_core`, `react-icons`; zod 3 as its own dependency |
| `@jwcarman/a2ui-chakra-charts` | The charts extension | core, `@chakra-ui/charts`, `recharts` |

Each package has two entry points, the split Acme already uses:

- `.` — the React implementations (browser).
- `./catalog` — React-free: the zod component APIs (whose `.describe()` text is what the model reads), the
  collection's instructions for the model, and its row-shape validator. Agent servers import only this.

The core's `./catalog` exports the collection type and `defineChakraCatalog()`. Packages ship compiled ESM + `.d.ts`
in `dist/` (today the code ships raw `.ts`, which only works inside a workspace). All packages share one version
and are released together *(my call)*.

### A collection

```ts
type Collection = {
  name: string;                       // 'charts'
  apis: ComponentApi[];               // zod APIs, from ./catalog
  instructions?: string;              // guidance for the model, appended to the catalog's
  validate?: (components, dataModel) => string[];   // row-shape problems, optional
};
// browser side adds: implementations: ComponentImplementation[]
```

### Catalog ids

An A2UI surface draws from exactly one catalog, so "basic + charts + data" must be one catalog with one id.
The library cannot publish a fixed id for every combination, so:

- **The basic catalog**: the stock basic catalog id from `@a2ui/web_core`, unchanged, rendered by
  `createBasicCatalog()`. Any agent that speaks it works, nothing to configure on the agent side.
- **The Chakra catalog (with or without extensions)**: the **app names its own catalog**; browser and agent server
  build it from the same definition, so they cannot drift. This is how Acme works today, and how A2UI custom
  catalogs are normally used (the agent is the app's own and is given the schema).

```ts
// catalog.ts — shared by browser and agent server (React-free)
import {defineChakraCatalog} from '@jwcarman/a2ui-chakra/catalog';
import {charts} from '@jwcarman/a2ui-chakra-charts/catalog';
export const myCatalog = defineChakraCatalog({id: 'https://myapp.example/catalog/v1', extensions: [charts]});
```

Agent server: `new A2uiGenerator([new CatalogConfig(myCatalog.catalog)])`; `myCatalog.validate(components, model)`
runs every family's and extension's validator. Browser: `createChakraCatalog(myCatalog, [chartsUi])` pairs each
extension API with its implementation and fails fast if one is missing.

Because the app owns the id, the app owns its versioning. The basic half always comes from whatever
`@a2ui/web_core` the app has installed. No catalog JSON is hosted by this project.

### Core renderer (from `basic.tsx`)

Keep the existing implementations; they are deliberately vanilla Chakra. Close the gaps the current README
lists, because a renderer people compare against others has to be complete:

- Apply `weight` (flex-grow inside Row/Column) and the `accessibility` props (label/description to ARIA).
- Exercise Tabs, Modal, ChoicePicker and Slider against real messages (gallery samples + tests).
- **Icons are pluggable (James).** People use whatever icon library they want. The agent's vocabulary does not
  change: the basic catalog's Icon `name` is a fixed list of names, so the agent never needs to know which
  library draws them. The app passes `icons` to `A2uiChakraProvider`: a partial map from those names (plus
  `fallback`) to any React component; anything not supplied uses the built-in Lucide set (`react-icons`).
  Unknown names draw `fallback`. Letting agents use names *beyond* the basic list would change the basic catalog
  contract, so that is out of scope (a possible future "icons" collection). Render SVG-path icons from the agent
  (today they are ignored) *(my call)*.
- Text stays Markdown via the app-supplied renderer (`MarkdownContext` / `MarkdownComponentContext`), exactly like
  the stock catalog. The gallery wires `@a2ui/markdown-it`.

### Charts and data collections (from `contract.ts`, `data.tsx`, `format.ts`)

Same components and props, made source-neutral:

- **Descriptions** drop SQL and `@result` wording. Data arrives through ordinary A2UI data-model bindings
  (`DynamicValue`, exactly as the basic catalog defines it); descriptions say what shape the rows must have
  ("an array of `{label, value}` objects"), not how to get them.
- **Formatting** goes through `Intl.NumberFormat`. `A2uiChakraProvider` takes `locale` and `currency`
  (default: browser locale, `USD`) *(my call)*; the `int | currency | pct | decimal1` format names stay.
- **View switcher** (bars ↔ table, line ↔ area ↔ table, donut ↔ bars ↔ table) stays in charts; it is a
  client-only affordance that never changes meaning. Its table view uses a plain Chakra table inside the charts
  package, so charts does not depend on the data collection.
- **`CHART_GUIDANCE`** splits into each collection's `instructions`, reworded to be domain-neutral.
- **`ScreenSkeleton`** is Acme's answer-screen shape; it is dropped from the public API *(my call)*.
  Per-component loading placeholders (rows not yet bound) stay.
- **Validation**: Acme's `server/screen-check.ts` (`visualProblems`) splits into each collection's `validate`,
  with messages that do not mention SQL.

### Provider and theming

Unchanged in spirit from `theme.ts` / `catalog.tsx`:

```tsx
<A2uiChakraProvider accent="teal" chartColors={[...]} system={mySystem} locale="en-GB" currency="GBP"
                    icons={{star: MyStarIcon, fallback: MyDotIcon}}>
  <A2uiSurface surface={surface} />
</A2uiChakraProvider>
```

`createA2uiSystem(overrides)` = Chakra `defaultConfig` + overrides, preflight on. Components use only semantic
tokens, the inherited `colorPalette`, and the chart color list.

### Quick start (what the README leads with)

```tsx
import {MessageProcessor} from '@a2ui/web_core';
import {A2uiSurface} from '@a2ui/react';
import {A2uiChakraProvider, createChakraCatalog} from '@jwcarman/a2ui-chakra';
import {myCatalog} from './catalog';

const processor = new MessageProcessor([createChakraCatalog(myCatalog)], onAction);
<A2uiChakraProvider accent="teal"><A2uiSurface surface={surface} /></A2uiChakraProvider>
```

Then the charts extension, and the basic catalog (`createBasicCatalog()`) for agents that speak it.

### Gallery site

A Vite app in the repo (`gallery/`), deployed to GitHub Pages:

- One page per component, grouped by core / collection: sample A2UI message sets (real v1.0 messages, checked
  into the repo), rendered live.
- Controls: accent palette, light/dark, locale/currency.
- A "paste messages" panel: paste a JSON array of A2UI messages, see the surface; shows processing errors.
- The same sample messages double as test fixtures.

### Quality

- Vitest + Testing Library (jsdom): every component renders from its sample messages; inputs write back to the
  data model; actions fire; validator cases ported from Acme's `visualProblems`.
- A test per collection that every API has an implementation and vice versa.
- `tsc --noEmit` strict and ESLint in CI (GitHub Actions) on every push/PR.

### Release

- Semver, all packages on one version, starting at `0.1.0`. A GitHub Actions workflow publishes every package to
  npm when a GitHub Release is created, using npm **trusted publishing** (OIDC, no stored token) with
  provenance *(my call)*. CHANGELOG.md kept by hand.

### Adding a collection (the recipe the README documents)

1. New package `packages/<name>` with `src/catalog.ts` (zod APIs with model-facing `.describe()`, instructions,
   optional validator) and `src/index.ts` (implementations).
2. Sample messages for each component under the gallery; they become the tests.
3. Add it to the release workflow's package list.

## Seeding the repo and public steps

Who does what *(my call; these are public and partly irreversible, so James does or approves each)*:

| Step | Who |
|---|---|
| Create public repo `jwcarman/a2ui-chakra` | Builder, only on James's explicit go-ahead |
| Confirm the `@jwcarman` npm scope exists (James's npm user) and configure trusted publishing for each package | James (needs his npm login) |
| Enable GitHub Pages for the gallery | Builder sets up the workflow; James flips the repo setting if needed |
| Cut the first `0.1.0` GitHub Release (which publishes) | James |

The plan ends with a checklist for James's steps rather than doing them.

Seeding:

1. Copy `packages/a2ui-chakra/src` from `a2ui-agent` into the new repo (history not preserved *(my call)*;
   the README credits the origin, commit `a678bec`).
2. Split it: `basic.tsx`, `theme.ts`, `catalog.tsx` → core; chart parts of `contract.ts` / `data.tsx` → charts;
   Stat, Insight, DataTable → data; `format.ts` → core (shared); `server/screen-check.ts` → each collection's validator.
3. Add the builds, then the de-Acme pass above.

## Left to the builder

- Build tooling (tsup vs plain `tsc`), lint config, folder layout inside each package.
- Exact gallery layout and visual design (it should look good in Chakra defaults and with a custom theme).
- Which sample messages per component, as long as every prop variant is exercised somewhere.
- Exact signatures of `defineCatalog` / `createChakraCatalog`, within the shapes above.
- How SVG-path icons are sized/colored, within Chakra conventions.
