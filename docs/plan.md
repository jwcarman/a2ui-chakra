# a2ui-chakra Implementation Plan

> **Historical (0.1).** The `defineCatalog` path and the data collection package this plan built were retired in 0.2:
> see [the Chakra catalog design](superpowers/specs/2026-12-04-chakra-catalog-design.md).

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A new public library, `jwcarman/a2ui-chakra`, that renders A2UI v1.0 screens with Chakra UI: a core for the basic catalog plus opt-in collections (charts, data), with a gallery site.

**Architecture:** An npm-workspaces monorepo with three packages (`@jwcarman/a2ui-chakra` core, `@jwcarman/a2ui-chakra-charts`, `@jwcarman/a2ui-chakra-data`) and a Vite gallery app. Every package has a browser entry (`.`, React implementations) and a React-free entry (`./catalog`, zod APIs + model instructions + row-shape validator). Apps combine core + collections with `defineCatalog()` under their own catalog id; the core alone keeps the stock basic catalog id.

**Tech Stack:** TypeScript (strict), React 19, Chakra UI v3, `@a2ui/react` + `@a2ui/web_core` 0.17, zod 3, Recharts 3 + `@chakra-ui/charts`, tsup, Vitest + Testing Library (jsdom), ESLint, Vite, GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-12-03-a2ui-chakra-design.md` (in `a2ui-agent`; Task 1 copies it into the new repo).

**Source to port:** `/Users/jcarman/IdeaProjects/a2ui-agent/packages/a2ui-chakra/src/*` and `/Users/jcarman/IdeaProjects/a2ui-agent/server/screen-check.ts`. Port, don't rewrite: keep the existing component code unless a task says otherwise.

## Global Constraints

- New repo lives at `/Users/jcarman/IdeaProjects/a2ui-chakra`, `git init` locally. **Do not create the GitHub repo, push, publish to npm, or cut a release.** Those are James's steps (Task 9 checklist).
- A2UI protocol v1.0 only. Messages look like `{"version":"1.0","createSurface":{"surfaceId","catalogId","components":[...]}}` and `{"version":"1.0","updateDataModel":{"surfaceId","path","value"}}`; bindings are `{"@path":"/x"}`; actions `{"event":{"name","context"}}`.
- Peer dependency ranges: `@a2ui/react` `^0.17.0`, `@a2ui/web_core` `^0.17.0`, `@chakra-ui/react` `^3.38.0`, `@emotion/react` `^11`, `react` / `react-dom` `^18 || ^19`, `react-icons` `^5`, `zod` `^3.25.76`; charts adds `@chakra-ui/charts` `^3.38.0`, `recharts` `^3.11.0`. The core must not depend on Recharts or `@chakra-ui/charts`.
- The core's basic components accept exactly the stock basic catalog props; never add or rename props on them.
- No SQL, `@result`, Acme, or analytics-app wording in any `.describe()` text, instructions, validator message, README or sample.
- Components use only Chakra semantic tokens, the inherited `colorPalette`, and theme context; no hard-coded colors or px font sizes.
- No warning suppression of any kind (`eslint-disable`, `@ts-ignore`, `@ts-expect-error`). No star imports or `export *`.
- License Apache-2.0. All packages share one version, `0.1.0`.
- Chakra preflight stays on (`createA2uiSystem` sets `preflight: true`).

## Review Focus

1. **Data arrives after components** (A2UI sends the screen first): every data/chart component shows a loading placeholder while its binding is `undefined`, then renders — not a crash or empty axes. Tests in Tasks 6 and 7.
2. **Malformed rows from an agent** (binding is an object or string, rows missing `value`, `NaN`): render what is valid, skip the rest, never throw. Tests in Tasks 6 and 7.
3. **Component name clashes**: two collections both defining `Stat`, or a collection redefining basic `Text` → `defineCatalog` throws naming both. Test in Task 3.
4. **Non-US locale/currency**: `en-GB`/`GBP` shows `£1,234`; `de-DE`/`EUR` shows `1.234 €`; `pct` always treats input as a fraction. Tests in Task 2.
5. **Pasting bad JSON in the gallery** (not JSON, not an array, unknown component): the panel shows the error and the rest of the page keeps working. Test in Task 8.

---

### Task 1: Scaffold the monorepo

**Files:**
- Create: `/Users/jcarman/IdeaProjects/a2ui-chakra/{package.json,tsconfig.base.json,vitest.config.ts,eslint.config.js,.gitignore,LICENSE,.github/workflows/ci.yml}`
- Create: `packages/core/{package.json,tsconfig.json,tsup.config.ts,src/index.ts,src/catalog/index.ts}`
- Create: `docs/design.md` (copy of the spec), `docs/plan.md` (copy of this plan)
- Test: `packages/core/test/smoke.test.ts`

**Interfaces:**
- Produces: workspace layout `packages/{core,charts,data}`, `gallery/`; root scripts `build`, `test`, `lint`, `typecheck` that run across workspaces; each package `exports` `"."` and `"./catalog"` (and core also `"./testing"`, Task 3) pointing at `dist/*.js` + `dist/*.d.ts`, built by tsup as ESM.

- [ ] **Step 1:** `git init`; root `package.json` (`private: true`, `workspaces: ["packages/*", "gallery"]`), Apache-2.0 `LICENSE`, `.gitignore` (`node_modules`, `dist`, `.DS_Store`). Install the dev toolchain and the peer deps (as devDependencies) at the latest versions satisfying Global Constraints.
- [ ] **Step 2:** Confirm `@a2ui/react` / `@a2ui/web_core` 0.17 still export what the seed uses (`createComponentImplementation`, `MarkdownComponentContext`, `useMarkdownRenderer`, `A2uiSurface`, `MessageProcessor`, `basicCatalog` and the `*Api` exports from `@a2ui/web_core/catalogs/basic/v1`, `CommonSchemas` from `@a2ui/web_core/v1_0`). Note any renames in `docs/notes-a2ui-0.17.md`; later tasks use the 0.17 names.
- [ ] **Step 3: Write the failing smoke test** — `packages/core/test/smoke.test.ts` imports `{VERSION}` from `../src` and expects `'0.1.0'`.
- [ ] **Step 4:** Run `npm test` — Expected: FAIL (`VERSION` not exported).
- [ ] **Step 5:** Export `VERSION = '0.1.0'` from `packages/core/src/index.ts`; empty `src/catalog/index.ts`; tsup builds both entries.
- [ ] **Step 6:** Run `npm run typecheck && npm run lint && npm test && npm run build` — Expected: all pass; `packages/core/dist/index.js` and `dist/catalog/index.js` exist.
- [ ] **Step 7:** `ci.yml`: on push and pull_request, Node 22, `npm ci`, then typecheck, lint, test, build.
- [ ] **Step 8:** Copy the spec and this plan into `docs/`. Commit: `chore: scaffold a2ui-chakra monorepo`.

### Task 2: Core theme, provider and formatting

**Files:**
- Create: `packages/core/src/theme.ts` (port `theme.ts`), `packages/core/src/format.ts` (port + locale), `packages/core/src/provider.tsx` (port `A2uiChakraProvider` from `catalog.tsx`)
- Modify: `packages/core/src/index.ts`
- Test: `packages/core/test/format.test.ts`, `packages/core/test/provider.test.tsx`

**Interfaces:**
- Produces (from `@jwcarman/a2ui-chakra`):
  - `type IconName` — the union of the basic catalog Icon's allowed names (derive it from `IconApi`'s schema in `@a2ui/web_core` 0.17)
  - `type IconComponent = ComponentType<{size?: number | string; 'aria-label'?: string; 'aria-hidden'?: boolean}>`
  - `type IconSet = Record<IconName | 'fallback', IconComponent>`; `LUCIDE_ICONS: IconSet` (the seed's `ICONS` map, `fallback` = `LuCircle`; lives in `src/icons.ts`)
  - `type A2uiTheme = {accent: string; chartColors: string[]; locale?: string; currency: string; icons: IconSet}`
  - `DEFAULT_THEME` (accent `'blue'`, the existing 8 chart colors, `locale` undefined = browser default, `currency` `'USD'`, `icons` `LUCIDE_ICONS`)
  - The provider's `icons` prop is `Partial<IconSet>`, merged over `LUCIDE_ICONS`
  - `useA2uiTheme(): A2uiTheme`, `createA2uiSystem(overrides?)`, `defaultSystem`
  - `type A2uiChakraProviderProps = Partial<Omit<A2uiTheme, 'icons'>> & {icons?: Partial<IconSet>; children: ReactNode; system?: SystemContext}`
  - `A2uiChakraProvider(props: A2uiChakraProviderProps)`
  - `type NumberFormat = 'int' | 'currency' | 'pct' | 'decimal1'`
  - `createFormatter({locale?, currency}): {format(v: unknown, f?: NumberFormat): string; nice(n: number, unit?: string, suffix?: string): string}`
  - `useFormatter()` — the formatter for the provider's locale/currency
  - `axisLabel(v: unknown): string` — unchanged from seed

- [ ] **Step 1: Write the failing tests**

```ts
const us = createFormatter({locale: 'en-US', currency: 'USD'});
expect(us.format(1234.4, 'int')).toBe('1,234');
expect(us.format(1234.4, 'currency')).toBe('$1,234');
expect(us.format(0.084, 'pct')).toBe('8.4%');
expect(us.format(6.12, 'decimal1')).toBe('6.1');
expect(us.format('n/a', 'int')).toBe('n/a');
expect(us.format(null)).toBe('');
expect(createFormatter({locale: 'en-GB', currency: 'GBP'}).format(1234, 'currency')).toBe('£1,234');
expect(createFormatter({locale: 'de-DE', currency: 'EUR'}).format(1234, 'currency')).toBe('1.234 €'); // non-breaking space
expect(us.nice(1234.56, '$')).toBe('$1,235');
expect(us.nice(8.44, '', '%')).toBe('8.4%');
expect(axisLabel('2025-03')).toBe('Mar 25');
```

`provider.test.tsx`: under `<A2uiChakraProvider icons={{star: Custom}}>` a child reading `useA2uiTheme().icons` gets `Custom` for `star` and `LUCIDE_ICONS.home` for `home`; every `IconName` has an entry in `LUCIDE_ICONS` (type-checked by `IconSet`, and asserted at runtime). A child calling `useFormatter()` under `<A2uiChakraProvider locale="en-GB" currency="GBP">` renders `£1,234` for `1234`; a child reading `useA2uiTheme().accent` under `accent="teal"` renders `teal`.

- [ ] **Step 2:** Run `npm test -w packages/core` — Expected: FAIL.
- [ ] **Step 3:** Implement with `Intl.NumberFormat` (currency: `maximumFractionDigits: 0`; pct: `style: 'percent'`, one fraction digit). Provider keeps the seed's `<Box colorPalette={accent} display="contents">` wrapper.
- [ ] **Step 4:** Run tests — Expected: PASS. Commit: `feat(core): theme, provider, locale-aware formatting`.

### Task 3: Catalog definitions and the test harness

**Files:**
- Create: `packages/core/src/catalog/define.ts` (React-free), `packages/core/src/create-catalog.ts` (browser), `packages/core/src/testing.tsx`
- Modify: `packages/core/src/catalog/index.ts`, `packages/core/src/index.ts`, `packages/core/package.json` (add `"./testing"` export)
- Test: `packages/core/test/define.test.ts`, `packages/core/test/create-catalog.test.tsx`

**Interfaces:**
- Produces (from `@jwcarman/a2ui-chakra/catalog`, no React imports anywhere under `src/catalog/`):
  - `type A2uiComponent = {id: string; component: string; [prop: string]: unknown}`
  - `type Validator = (components: A2uiComponent[], dataModel: unknown) => string[]`
  - `type ComponentApi = {name: string; schema: z.ZodTypeAny}`
  - `type Collection = {name: string; apis: ComponentApi[]; instructions?: string; validate?: Validator}`
  - `type CatalogDefinition = {id: string; collections: Collection[]; catalog: Catalog; instructions: string; validate: Validator}` (`Catalog` = the type `basicCatalog.derive` returns)
  - `BASIC_CATALOG_ID: string` — the stock basic catalog's id
  - `defineCatalog(opts: {id: string; collections: Collection[]; instructions?: string}): CatalogDefinition`
  - `rowsAt(dataModel: unknown, path: unknown): unknown` — resolves a `/a/b` path (the seed's `at`), for collection validators
- Produces (from `@jwcarman/a2ui-chakra`):
  - `type CollectionUi = {name: string; implementations: ComponentImplementation[]}`
  - `createChakraCatalog(def?: CatalogDefinition, uis?: CollectionUi[]): Catalog`
- Produces (from `@jwcarman/a2ui-chakra/testing`):
  - `renderMessages(messages: unknown[], opts?: {catalog?: Catalog; theme?: Omit<A2uiChakraProviderProps, 'children'>}): {actions: unknown[]; processor: MessageProcessor} & RenderResult` — mounts the provider, a `MessageProcessor([catalog], a => actions.push(a))`, processes the messages, renders an `A2uiSurface` per surface; wires `@a2ui/markdown-it` into `MarkdownContext`. Default catalog: `createChakraCatalog()`.
  - `surface(components: A2uiComponent[], data?: Record<string, unknown>, catalogId?: string): unknown[]` — builds the `createSurface` + `updateDataModel` messages (surfaceId `'s1'`, root data path `/`), so tests stay short.

- [ ] **Step 1: Write the failing tests**

```ts
const fake = (name: string, extra = {}): Collection => ({name, apis: [{name: 'Stat', schema: z.object({label: z.string()})}], ...extra});
const def = defineCatalog({id: 'https://example.test/cat/v1', collections: [fake('a', {instructions: 'Use Stat for headline numbers.'})]});
expect(def.catalog.id).toBe('https://example.test/cat/v1');               // use 0.17's id accessor
expect([...def.catalog.components.keys()]).toEqual(expect.arrayContaining(['Text', 'Row', 'Stat']));
expect(def.instructions).toContain('Use catalog "https://example.test/cat/v1" for every surface.');
expect(def.instructions).toContain('Use Stat for headline numbers.');
expect(() => defineCatalog({id: 'x', collections: [fake('a'), fake('b')]})).toThrow('Component "Stat" is defined by both "a" and "b"');
expect(() => defineCatalog({id: 'x', collections: [{name: 'c', apis: [{name: 'Text', schema: z.object({})}]}]})).toThrow('Component "Text" is defined by both "basic" and "c"');
const v = defineCatalog({id: 'x', collections: [fake('a', {validate: () => ['p1']}), {name: 'b', apis: [], validate: () => ['p2']}]});
expect(v.validate([], {})).toEqual(['p1', 'p2']);
expect(rowsAt({a: {b: [1]}}, '/a/b')).toEqual([1]);
```

`create-catalog.test.tsx`: `createChakraCatalog()` has id `BASIC_CATALOG_ID` and 18 components; `createChakraCatalog(def, [])` for a def with `Stat` throws `'No implementation for "Stat" (collection "a")'`; `renderMessages(surface([{id: 'root', component: 'Text', text: 'Hello **there**'}]))` shows `Hello` and a `<strong>there</strong>` (this one stays red until Task 4 adds Text — mark it `it.todo` here and enable in Task 4).

- [ ] **Step 2:** Run tests — Expected: FAIL.
- [ ] **Step 3:** Implement `defineCatalog` over `basicCatalog.derive({catalogId, components: [...basic names, ...apis], functions: [...basic function names], instructions})` (the seed's `server/index.ts` lines 33–40 show the call). Instructions = the "Use catalog" line, then each collection's `instructions`, then `opts.instructions`, joined by `\n`. `createChakraCatalog` derives the same way from implementations (basic implementations from Task 4 are imported here; until then an empty array is fine).
- [ ] **Step 4:** Run tests — Expected: PASS. Commit: `feat(core): defineCatalog, createChakraCatalog, test harness`.

### Task 4: Port the 18 basic components

**Files:**
- Create: `packages/core/src/basic/{layout.tsx,content.tsx,input.tsx,index.ts}` (split of seed `basic.tsx` by its existing `// ----` sections; Icon draws from `useA2uiTheme().icons`, not a module-level map)
- Create: `packages/core/samples/<Component>.json` for all 18 — each file is `{"title": string, "messages": unknown[]}[]`, every enum value of every prop appearing in some sample
- Test: `packages/core/test/basic.test.tsx`

**Interfaces:**
- Consumes: `renderMessages`, `surface` (Task 3).
- Produces: `BASIC_IMPLEMENTATIONS` (18, exported from `@jwcarman/a2ui-chakra`); sample files under `packages/core/samples/` (the gallery imports them in Task 8).

- [ ] **Step 1: Write the failing tests**
  - Every sample file renders without throwing and without console errors (one `it.each` over `samples/*.json`).
  - `Button` with `action: {event: {name: 'ask', context: {q: 'hi'}}}`, clicked → `actions[0]` has event name `'ask'` and context `{q: 'hi'}`.
  - `TextField` bound to `{"@path": "/name"}`, typed `Ada` → `processor` data model `/name` is `'Ada'`. Same pattern for `CheckBox` (`true`), `ChoicePicker` multiple (`['a','c']`), `Slider` (`40`), `DateTimeInput` (`'2026-12-03'`).
  - `Tabs`: clicking the second tab shows its child's text. `Modal`: content hidden until trigger clicked, then visible; close button hides it.
  - `Icon` with an unknown name renders the `fallback` icon and no error.
  - `Icon` `name: 'star'` rendered with `renderMessages(..., {theme: {icons: {star: TestStar}}})` (where `TestStar` renders `<svg data-testid="test-star"/>`) shows `test-star`.
  - Enable the `it.todo` from Task 3.
- [ ] **Step 2:** Run `npm test -w packages/core` — Expected: FAIL.
- [ ] **Step 3:** Port the seed implementations unchanged except imports; register them in `createChakraCatalog`.
- [ ] **Step 4:** Run tests — Expected: PASS. Commit: `feat(core): Chakra implementations of the basic catalog`.

### Task 5: Close the core's conformance gaps

**Files:**
- Modify: `packages/core/src/basic/{layout.tsx,content.tsx,input.tsx}`
- Create: samples exercising `weight`, `accessibility`, SVG-path icons
- Test: `packages/core/test/conformance.test.tsx`

**Interfaces:** none new; behavior only. Check the exact shapes of `weight`, `accessibility` and the icon path form in `@a2ui/web_core` 0.17's basic catalog schema and in the [v1.0 basic catalog implementation guide](https://a2ui.org/specification/v1.0-basic-catalog-implementation-guide/); follow the guide where it is specific.

- [ ] **Step 1: Write the failing tests**
  - A Row child with `weight: 2` next to one with `weight: 1` → wrappers have `flex-grow` 2 and 1; children without `weight` have no `flex-grow`.
  - A Button with `accessibility: {label: 'Save draft'}` → `getByRole('button', {name: 'Save draft'})`; with a `description` → `aria-describedby` points at an element containing it. Same for TextField and Image.
  - An Icon whose name is an SVG path → an `<svg>` containing a `<path d=…>` with that path, `currentColor` fill, size 20.
- [ ] **Step 2:** Run tests — Expected: FAIL.
- [ ] **Step 3:** Implement. `weight` is applied by the parent (Row/Column/List) wrapping each child, since A2UI children don't know their parent.
- [ ] **Step 4:** Run tests — Expected: PASS. Commit: `feat(core): weight, accessibility props, SVG-path icons`.

### Task 6: The data collection (Stat, Insight, DataTable)

**Files:**
- Create: `packages/data/{package.json,tsconfig.json,tsup.config.ts}`, `packages/data/src/catalog/{apis.ts,validate.ts,index.ts}`, `packages/data/src/{stat.tsx,insight.tsx,table.tsx,index.ts}`, `packages/data/samples/*.json`
- Test: `packages/data/test/{validate.test.ts,render.test.tsx}`

**Interfaces:**
- Consumes: `Collection`, `CollectionUi`, `Validator`, `rowsAt`, `useFormatter`, `useA2uiTheme`, `renderMessages`, `surface`, `defineCatalog`, `createChakraCatalog` (Tasks 2–3).
- Produces: `data: Collection` (from `@jwcarman/a2ui-chakra-data/catalog`, also `StatApi`, `InsightApi`, `DataTableApi`); `dataUi: CollectionUi` (from `@jwcarman/a2ui-chakra-data`). Charts (Task 7) does **not** import this package.

- [ ] **Step 1: Write the failing tests**
  - `validate.test.ts` (port the DataTable branch of `visualProblems`): a DataTable whose `rows` binding points at nothing → one message containing `nothing was ever put there`; rows missing a column key → message naming the missing key; good rows → `[]`. No message contains `SQL`.
  - `render.test.tsx`: Stat with `value` bound to an unset path shows a skeleton (`aria-busy`), and after an `updateDataModel` shows the value; DataTable with `format: 'currency'` under `currency="GBP"` locale `en-GB` shows `£1,234`; DataTable bound to a string (`"oops"`) renders an empty table, no throw; Insight `tone: 'warning'` renders a warning alert with title and text; every sample renders.
  - A test that every API in `data.apis` has an implementation in `dataUi` and vice versa.
  - A test that no `.describe()` text in `apis.ts` matches `/sql|@result/i`.
- [ ] **Step 2:** Run `npm test -w packages/data` — Expected: FAIL.
- [ ] **Step 3:** Port from the seed `contract.ts` / `data.tsx`, rewording descriptions to source-neutral (rows are "an array of objects keyed by column key"; values are bound with `{"@path": ...}`). Formatting goes through `useFormatter()`. `instructions` = the Stat / Insight / DataTable lines of the seed's `CHART_GUIDANCE`, domain-neutral.
- [ ] **Step 4:** Run tests — Expected: PASS. Commit: `feat(data): Stat, Insight, DataTable collection`.

### Task 7: The charts collection

**Files:**
- Create: `packages/charts/{package.json,tsconfig.json,tsup.config.ts}`, `packages/charts/src/catalog/{apis.ts,validate.ts,index.ts}`, `packages/charts/src/{switchable.tsx,plain-table.tsx,bar-donut.tsx,line-area.tsx,sparkline.tsx,bar-list.tsx,bar-segment.tsx,scatter.tsx,radar.tsx,index.ts}`, `packages/charts/samples/*.json`
- Test: `packages/charts/test/{validate.test.ts,render.test.tsx}`

**Interfaces:**
- Consumes: as Task 6.
- Produces: `charts: Collection` (from `@jwcarman/a2ui-chakra-charts/catalog`, also each `*Api`); `chartsUi: CollectionUi` (from `@jwcarman/a2ui-chakra-charts`). Component names unchanged: `Chart`, `LineChart`, `AreaChart`, `Sparkline`, `BarList`, `BarSegment`, `ScatterChart`, `RadarChart`.

- [ ] **Step 1: Write the failing tests**
  - `validate.test.ts`: port every chart branch of `visualProblems` with one failing and one passing case each (Chart/BarList/BarSegment need `{label, value}` with numeric value; Line/Area need `x` and every series key; Sparkline needs numeric `y` default `value`; Scatter needs numeric `x` and `y`; Radar needs `axis` and series keys). No message contains `SQL`.
  - `render.test.tsx` (jsdom has no layout: stub `ResizeObserver` and give `Chart.Root` a fixed size in the test setup): each chart with an unset binding shows `aria-busy` placeholder; each with a string binding or rows containing `{label: 'x', value: NaN}` renders without throwing; Chart `kind: 'bar'` offers view switcher items `Bars` and `Table`, and picking `Table` shows a table with the formatted values; LineChart offers `Line`, `Area`, `Table`; every sample renders.
  - API ↔ implementation parity test; no `/sql|@result/i` in descriptions.
- [ ] **Step 2:** Run `npm test -w packages/charts` — Expected: FAIL.
- [ ] **Step 3:** Port from the seed `data.tsx` (one file per component group as listed), `Switchable` and `PlainTable` into their own files. Rewrite descriptions source-neutral; `instructions` = the chart lines of `CHART_GUIDANCE`, domain-neutral.
- [ ] **Step 4:** Run tests — Expected: PASS. Commit: `feat(charts): chart collection`.

### Task 8: Gallery site

**Files:**
- Create: `gallery/{package.json,index.html,vite.config.ts,src/main.tsx,src/App.tsx,src/catalog.ts,src/ComponentPage.tsx,src/PastePanel.tsx,src/Controls.tsx}`, `.github/workflows/pages.yml`
- Test: `gallery/test/paste-panel.test.tsx`

**Interfaces:**
- Consumes: `defineCatalog`, `createChakraCatalog`, `A2uiChakraProvider`, `data`/`dataUi`, `charts`/`chartsUi`, and every package's `samples/*.json`.
- Produces: `parseMessages(text: string): {messages: unknown[]} | {error: string}` in `PastePanel.tsx`.

- [ ] **Step 1: Write the failing tests**

```ts
expect(parseMessages('not json')).toEqual({error: expect.stringContaining('JSON')});
expect(parseMessages('{"version":"1.0"}')).toEqual({error: 'Expected a JSON array of A2UI messages'});
expect(parseMessages('[{"version":"1.0","createSurface":{"surfaceId":"p","catalogId":"x","components":[]}}]')).toHaveProperty('messages');
```

  Plus: rendering `<PastePanel>` and submitting a message array with an unknown component shows the processor's error text in the panel, and the panel can then render a valid paste.
- [ ] **Step 2:** Run `npm test -w gallery` — Expected: FAIL.
- [ ] **Step 3:** Build the app: sidebar grouped Core / Data / Charts listing components; each page renders that component's samples live (each sample in its own `MessageProcessor`); controls for accent (Chakra palettes), light/dark (`next-themes` per Chakra v3 docs), locale + currency; the paste panel. The gallery's catalog is `defineCatalog({id: 'https://jwcarman.github.io/a2ui-chakra/gallery/v1', collections: [data, charts]})`, and the paste panel accepts both that id and `BASIC_CATALOG_ID`. Vite `base: '/a2ui-chakra/'`.
- [ ] **Step 4:** Run tests, then `npm run build -w gallery` and `npx vite preview` — Expected: tests pass; every component page loads with no console errors (check in the browser).
- [ ] **Step 5:** `pages.yml`: on push to `main` and on release, build packages then gallery, deploy `gallery/dist` with `actions/deploy-pages`. Commit: `feat(gallery): component gallery and paste panel`.

### Task 9: Release workflow, docs, and James's checklist

**Files:**
- Create: `.github/workflows/release.yml`, `README.md`, `packages/*/README.md`, `CHANGELOG.md`, `docs/LAUNCH-CHECKLIST.md`
- Test: `scripts/check-packages.test.ts`

**Interfaces:**
- Consumes: everything above.

- [ ] **Step 1: Write the failing test** — `check-packages.test.ts`: for each package, `package.json` has version `0.1.0`, `license: 'Apache-2.0'`, `repository.url` `https://github.com/jwcarman/a2ui-chakra`, `publishConfig.access: 'public'`, `files: ['dist', 'README.md']`, `exports` `.` and `./catalog` resolve to files that exist after `npm run build`; core's dependencies and peerDependencies contain neither `recharts` nor `@chakra-ui/charts`; charts' and data's peerDependencies include `@jwcarman/a2ui-chakra: ^0.1.0`.
- [ ] **Step 2:** Run it — Expected: FAIL. Fix the `package.json`s; run — Expected: PASS.
- [ ] **Step 3:** `release.yml`: on `release: published`, `permissions: {id-token: write, contents: read}`, build + test, then `npm publish --provenance --access public` for core, then data and charts (trusted publishing, no `NPM_TOKEN`).
- [ ] **Step 4:** Root README leads with the spec's Quick start (core only), then "Adding collections" (shared `catalog.ts` with `defineCatalog`, agent server `new A2uiGenerator([new CatalogConfig(myCatalog.catalog)])`, browser `createChakraCatalog(myCatalog, [dataUi, chartsUi])`), Theming, Icons (bring any library via `icons`; the agent's vocabulary is the basic catalog's fixed name list), the preflight note, "Adding a collection" recipe, and credit to the origin (`jwcarman/a2ui-agent` commit `a678bec`). Each package README: install line + its components. `CHANGELOG.md`: `## 0.1.0` entry.
- [ ] **Step 5:** `docs/LAUNCH-CHECKLIST.md` — James's steps, in order: create public GitHub repo `jwcarman/a2ui-chakra` and push; enable Pages (source: GitHub Actions); confirm the `@jwcarman` npm scope; configure trusted publishing for each of the three packages (repo `jwcarman/a2ui-chakra`, workflow `release.yml`); create GitHub Release `v0.1.0`; verify the three packages on npm and the gallery URL.
- [ ] **Step 6:** Run `npm run typecheck && npm run lint && npm test && npm run build` — Expected: all pass. Commit: `chore: release workflow, docs, launch checklist`.
