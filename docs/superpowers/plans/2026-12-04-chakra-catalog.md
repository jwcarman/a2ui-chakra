# Chakra Catalog Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One consistent Chakra A2UI catalog (rulebook enforced by shared code and a rules test), charts as the only
extension package, the basic catalog as a thin adapter, a2ui-agent moved over, released as 0.2.0.

**Architecture:** New code lives in core under `src/chakra/` (React) and `src/catalog/chakra/` (zod, React-free),
reachable only through `defineChakraCatalog` until Task 9 retires the old path. Shared rule primitives
(`TONE`, `SIZE`, `FORMAT`, `ORIENTATION`, `listOf`, `defineInput`, `defineContainer`, `paletteFor`, `InputShell`,
`ContainerShell`) are imported by every component; `checkRules(apis)` (exported from `./testing`) fails tests for
any API that breaks the rulebook. Implementations are ported from the collection packages, then those packages are
retired.

**Tech Stack:** TypeScript, zod 3, @a2ui/web_core + @a2ui/react 0.17, Chakra UI v3, @chakra-ui/charts + Recharts,
vitest + Testing Library, tsup, npm workspaces.

**Spec:** `docs/superpowers/specs/2026-12-04-chakra-catalog-design.md`

## Global Constraints

- The rulebook in the spec applies to every component with no exceptions; its prop tables are the API.
- `tone`: `neutral | info | success | warning | error` → palettes gray, blue, green, orange, red. Default `neutral`; Alert defaults to `info`.
- `size` and `gap`: `sm | md | lg`. `orientation`: `horizontal | vertical`.
- `format`: `integer | decimal | currency | percent | compact`. `percent` reads fractions (0.25 → 25%); `decimal` up to two places; `currency` whole units in the provider currency.
- Inputs declare `@checks` and `@accessibility` (A2UI wire names), never `checks`/`accessibility`.
- Banned prop names: `detail`, `helperText`, `legend`, `caption`, `cite`, `src`, `rows`, `steps`, `tabs`, `content`, `unit`, `suffix`, `checks`, `accessibility`; `text` only on Text, Heading, Badge, Link, Blockquote.
- `src/catalog/**` is React-free and imports no `../` path.
- Model-facing text has no analytics or SQL terms (`sql|@result|revenue|spend|analytics|query`).
- No warning suppressions, no `@ts-ignore`, no star imports. Run tests from the repo root (`npx vitest run <path>`).
- Families (for `exclude`): `layout`, `text`, `inputs`, `overlays`, `navigation`, `status`, `data`. Button, Menu and Fieldset belong to `inputs`.
- Old `defineCatalog`, basic implementations and collection packages stay untouched until Task 9 (charts is rewritten in place in Task 8).

## Review Focus

- A list prop (`items`, `options`, `data`) bound to a path that holds a non-array, or an array with malformed entries: renders the good entries, never throws. → Task 2 `listOf` reader test, plus one malformed-data test per family.
- An input whose `@checks` fail on first render: shows the first error in place of `description` and sets `aria-invalid`. → Task 2 `InputShell` test.
- `percent` given 25 instead of 0.25 shows 2,500%; the validator flags a `percent` series whose values are all > 1. → Task 8 validator test.
- A chart whose `x`/`y`/`series` names a field missing from the rows: `validate` names the missing field and the fields that exist. → Task 8.
- An app that excludes a family: those components are absent from the catalog, its prompt instructions omit them, and `validate` still runs for the rest. → Task 1.

---

### Task 1: Rule primitives, `defineChakraCatalog`, formatter

**Files:**
- Create: `packages/core/src/catalog/chakra/rules.ts`, `packages/core/src/catalog/chakra/define.ts`, `packages/core/src/catalog/chakra/index.ts`
- Modify: `packages/core/src/catalog/index.ts` (re-export), `packages/core/src/format.ts`
- Test: `packages/core/test/chakra/define.test.ts`, `packages/core/test/format.test.ts`

**Interfaces:**
- Produces (React-free, `@jwcarman/a2ui-chakra/catalog`):
  - `TONE`, `SIZE`, `FORMAT`, `ORIENTATION` (zod enums); `type Tone`, `Size`, `Format`.
  - `listOf<T extends z.ZodTypeAny>(item: T): z.ZodTypeAny` and `isListOf(schema: z.ZodTypeAny): boolean`.
  - `defineInput(name: string, valueSchema: z.ZodTypeAny, extra: z.ZodRawShape, describe: string): ComponentApi` — adds `label` (required DynamicString), `value`, `description?`, `disabled?`, `'@checks'?`, `'@accessibility'?`, `action?`; marks the API as an input (`isInputApi(api)`).
  - `defineContainer(name: string, extra: z.ZodRawShape, describe: string): ComponentApi` — adds `title?`, `description?`, `child`, `actions?` (ChildList of Button ids); `isContainerApi(api)`.
  - `type Family = 'layout'|'text'|'inputs'|'overlays'|'navigation'|'status'|'data'`; `type FamilyDef = {name: Family; apis: ComponentApi[]; instructions: string; validate?: Validator}`.
  - `defineChakraCatalog(opts: {id: string; exclude?: Family[]; extensions?: Collection[]; instructions?: string}): ChakraCatalogDefinition` where `ChakraCatalogDefinition = CatalogDefinition & {families: Family[]}`.
  - `CONVENTIONS: string` — the one conventions paragraph (tone words, format, binding lists, field naming).
- Produces (React): `Formatter.format(v, f)` accepts the five new `Format` values (old `int|pct|decimal1` keep working until Task 9).

- [ ] **Step 1: Write failing tests**

```ts
it('builds a catalog with no basic components', () => {
  const def = defineChakraCatalog({id: 'x', exclude: ALL_FAMILIES});
  expect([...def.catalog.components.keys()]).toEqual([]);
  expect([...def.catalog.functions.keys()]).toEqual([...basicCatalog.functions.keys()]);
});
it('starts its instructions with the conventions, then one paragraph per included family', () => {
  const def = defineChakraCatalog({id: 'x', exclude: ['overlays']});
  expect(def.instructions.startsWith(CONVENTIONS)).toBe(true);
  expect(def.instructions).not.toContain('Dialog');
});
it('throws naming both owners when an extension redefines a family component', ...);
it('combines every family and extension validator', ...);
it('listOf accepts a literal array or a binding and nothing else', () => {
  const s = listOf(z.object({label: z.string()}));
  expect(s.safeParse([{label: 'a'}]).success).toBe(true);
  expect(s.safeParse({'@path': '/x'}).success).toBe(true);
  expect(s.safeParse('nope').success).toBe(false);
  expect(isListOf(s)).toBe(true);
});
it('defineInput adds the shared input props', () => {
  const api = defineInput('Probe', C.DynamicString, {}, 'd');
  expect(Object.keys(api.schema.shape)).toEqual(expect.arrayContaining(['label', 'value', 'description', 'disabled', '@checks', '@accessibility', 'action']));
  expect(api.schema.safeParse({value: 'x'}).success).toBe(false); // label required
});
// format.test.ts
expect(f.format(0.25, 'percent')).toBe('25%');
expect(f.format(1234.567, 'decimal')).toBe('1,234.57');
expect(f.format(1234, 'currency')).toBe('$1,234');
expect(f.format(1234567, 'compact')).toBe('1.2M');
expect(f.format(1234.4, 'integer')).toBe('1,234');
```

- [ ] **Step 2: Run, confirm they fail** — `npx vitest run packages/core/test/chakra packages/core/test/format.test.ts`
- [ ] **Step 3: Implement.** `defineChakraCatalog` reuses `defineCatalog`'s duplicate check but derives with only family + extension APIs and `basicCatalog.functions`. Families register through a `FAMILIES` map that later tasks fill (empty arrays now). Percent uses `maximumFractionDigits: 1`, trailing zeros dropped.
- [ ] **Step 4: Run, confirm they pass; run `npx vitest run packages/core` (old tests untouched)**
- [ ] **Step 5: Commit** `feat(core): Chakra catalog rule primitives and defineChakraCatalog`

### Task 2: React shells, `paletteFor`, `checkRules`, `createChakraCatalog` for the new definition

**Files:**
- Create: `packages/core/src/chakra/shells.tsx`, `packages/core/src/chakra/tone.ts`, `packages/core/src/chakra/lists.ts`, `packages/core/src/chakra/index.ts`, `packages/core/src/rules.ts`
- Modify: `packages/core/src/create-catalog.ts`, `packages/core/src/index.ts`, `packages/core/src/testing.tsx`
- Test: `packages/core/test/chakra/shells.test.tsx`, `packages/core/test/chakra/rules.test.ts`

**Interfaces:**
- Consumes: Task 1.
- Produces:
  - `paletteFor(tone?: string): string` (unknown → gray).
  - `readList<T>(value: unknown, isItem: (v: unknown) => v is T): T[]` — non-array → `[]`, malformed entries skipped.
  - `<InputShell label description isValid validationErrors accessibilityRef>` — the one input layout (ported from `packages/forms/src/field.tsx`).
  - `useInputValue(props)` → `{value, write(next)}` where `write` sets the bound value then fires `props.action` (write-then-send).
  - `<ContainerShell title description actions buildChild>{child}</ContainerShell>`.
  - `checkRules(apis: ComponentApi[], opts?: {charts?: boolean}): string[]` from `@jwcarman/a2ui-chakra/testing`, one message per broken rule (the spec's rules-test list).
  - `createChakraCatalog(def: ChakraCatalogDefinition, uis?: CollectionUi[])` builds from the family implementations plus `uis` (old `CatalogDefinition` path unchanged until Task 9).
  - `FAMILY_UI: Record<Family, ReactComponentImplementation[]>` registry that Tasks 3–7 fill.

- [ ] **Step 1: Failing tests**: `InputShell` shows `description`, and on failing `@checks` shows the first error instead and sets `aria-invalid="true"` on the control; `useInputValue.write` writes before the action leaves (record the bound value inside the action listener, as in `packages/forms/test/render.test.tsx`); `readList` skips `[1, null, {label:'ok'}]` to one item; `checkRules` returns a message for each of: an input without `label`, a `tone` that is a fresh `z.enum([...])`, a prop named `helperText`, an `items` prop not built with `listOf`, a chart API with `data` but no `x`; returns `[]` for an API built only from the primitives.
- [ ] **Step 2: Run, confirm failures.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run `npx vitest run packages/core`; all pass.**
- [ ] **Step 5: Commit** `feat(core): shared shells, tone palette, list reader and the rules check`

### Task 3: Layout and text families

**Files:** Create `packages/core/src/catalog/chakra/{layout,text}.ts`, `packages/core/src/chakra/{layout,text}.tsx`, `packages/core/samples/chakra/<Component>.json` (one per component), `packages/core/test/chakra/{layout,text}.test.tsx`. Modify `packages/core/src/catalog/chakra/define.ts` (register), `packages/core/src/chakra/index.ts`. Move Grid's API/impl from `catalog/layout.ts`/`layout.tsx` into the layout family (keep the `layout` export as an alias until Task 9).

**Interfaces:** Consumes Tasks 1–2. Produces APIs exactly as the spec's Layout and Text-and-media tables: Row, Column, Grid, Card, Tabs, Accordion, Divider; Heading, Text, Link, Blockquote, CodeBlock, Image, Avatar, Icon, QrCode, Video, Audio, DataList.

- [ ] **Step 1: Failing tests** (per component, plus):
  - `checkRules([...layout.apis, ...text.apis])` returns `[]`.
  - Row/Column/Grid `gap: 'lg'` renders a larger gap than `'sm'`; templated `children` render once per data item.
  - Card renders title, description, child and `actions` buttons in the footer; Card without title renders no header.
  - Heading `level: 1|2|3` renders `h1|h2|h3`; Text `size: 'sm'` renders smaller than `'lg'`; Text keeps markdown.
  - Link renders `<a target="_blank" rel="noopener noreferrer">` for https and plain text for `javascript:`.
  - Image renders `alt`; Avatar shows initials without `url`; Audio shows `title`.
  - Tabs/Accordion/DataList read `items` from a binding; malformed items skipped.
  - Every sample renders with no console errors (same harness as `packages/core/test/basic.test.tsx`).
- [ ] **Step 2: Run, confirm failures.**
- [ ] **Step 3: Implement**, porting from `packages/core/src/basic/{layout,content}.tsx`, `packages/content/src/*`, `packages/navigation/src/accordion.tsx`. Family instructions: one short paragraph each.
- [ ] **Step 4: `npx vitest run packages/core` passes; gallery: add `Chakra · Layout` and `Chakra · Text` groups reading `packages/core/samples/chakra/` filtered by family; `npx vitest run gallery` passes.**
- [ ] **Step 5: Commit** `feat(core): Chakra catalog layout and text families`

### Task 4: Inputs family (inputs, choices, Fieldset, Button, Menu)

**Files:** Create `packages/core/src/catalog/chakra/inputs.ts`, `packages/core/src/chakra/inputs/*.tsx`, samples, `packages/core/test/chakra/inputs.test.tsx`.

**Interfaces:** Consumes Tasks 1–2 (`defineInput`, `InputShell`, `useInputValue`, `listOf`). Produces the spec's Inputs table plus RadioGroup, Select, SegmentedControl, CheckboxGroup (`options: listOf({label, value, description?})`), Fieldset, Button, Menu.

- [ ] **Step 1: Failing tests:**
  - `checkRules(inputs.apis)` returns `[]`; every input API `isInputApi`.
  - For each input: typing/clicking writes the bound value; `action` fires after the write with the new value in its context; failing `@checks` shows the error.
  - NumberInput writes numbers, `null` when emptied, nothing for `-` or `1.` (port the existing forms tests).
  - TextField `type: 'password'` masks; `'multiline'` renders a textarea; `'email'` sets `type="email"`.
  - DateTimeInput `type: 'time'` renders a time input.
  - CheckboxGroup writes a string array; `variant: 'chips'` renders toggle chips.
  - Select/RadioGroup read `options` from a binding.
  - Button renders `label` and `icon`; `tone: 'error'` uses the red palette; `disabled` blocks the action.
  - Menu items fire their own actions; `tone: 'error'` items are red.
- [ ] **Step 2–4:** fail, implement (port `packages/forms/src/*`, `packages/core/src/basic/input.tsx`, `packages/navigation/src/menu.tsx`), pass; gallery group `Chakra · Inputs`.
- [ ] **Step 5: Commit** `feat(core): Chakra catalog inputs family`

### Task 5: Overlays and navigation families

**Files:** `packages/core/src/catalog/chakra/{overlays,navigation}.ts`, `packages/core/src/chakra/{overlays,navigation}.tsx`, samples, tests.

**Interfaces:** Dialog and Drawer via `defineContainer` plus `trigger` (and Drawer `placement`); Breadcrumb `items: listOf({label, action?})`; Pagination `value, total, pageSize?, action?`.

- [ ] **Step 1: Failing tests:** `checkRules` clean; clicking the trigger opens Dialog/Drawer showing title, description, child and actions; Escape closes; Breadcrumb's last item is not a button and has `aria-current="page"`; Pagination writes `value` then fires `action` with the page in context; `total: 0` renders nothing.
- [ ] **Step 2–4:** fail, implement (port `packages/core/src/basic/layout.tsx` Modal, `packages/navigation/src/{drawer,breadcrumb,pagination}.tsx`), pass; gallery groups.
- [ ] **Step 5: Commit** `feat(core): Chakra catalog overlays and navigation families`

### Task 6: Status family

**Files:** `packages/core/src/catalog/chakra/status.ts`, `packages/core/src/chakra/status.tsx`, samples, tests.

**Interfaces:** Badge, Alert, Progress (`variant: bar|circle`), Steps (`items`, `value`), Timeline (`items`), EmptyState (`defineContainer`-style title/description/actions plus `icon`), per the spec.

- [ ] **Step 1: Failing tests:** `checkRules` clean; each tone renders its palette and unknown tones render the default; Alert defaults to info; Steps marks items before `value` complete and reads `value` from a binding; Timeline reads bound `items`; EmptyState renders `actions`.
- [ ] **Step 2–4:** fail, implement (port `packages/status/src/*`), pass; gallery group.
- [ ] **Step 5: Commit** `feat(core): Chakra catalog status family`

### Task 7: Data family

**Files:** `packages/core/src/catalog/chakra/data.ts` (+ `validate`), `packages/core/src/chakra/data.tsx`, samples, tests.

**Interfaces:** Stat (`label, value, format?, description?, change?, trend?, tone?`); DataTable (`title?, data: listOf(record), columns: [{key, label, align?, format?}], highlightRow?`). Family `validate`: DataTable `data` bound to a path that holds rows, and every column `key` is a field of the rows (message names the missing keys and the fields that exist, same style as `packages/data/src/catalog/validate.ts`).

- [ ] **Step 1: Failing tests:** `checkRules` clean; Stat formats a number `value` with `format` and shows text values as is; DataTable formats cells per column and right-aligns `align: 'right'`; validator messages for a missing key and an unbound path.
- [ ] **Step 2–4:** fail, implement (port `packages/data/src/{stat,table}.tsx`), pass; gallery group.
- [ ] **Step 5: Commit** `feat(core): Chakra catalog data family`

### Task 8: Charts, rewritten in place

**Files:** Rewrite `packages/charts/src/catalog/{apis,index,validate}.ts` and `packages/charts/src/*.tsx`; delete `switchable.tsx`, `bar-donut.tsx`, `line-area.tsx` after splitting; new `chart-frame.tsx` (title, description, Chart/Table toggle); samples per chart; tests.

**Interfaces:**
- Produces `charts: Collection` (an extension for `defineChakraCatalog`) and `chartsUi`; APIs per the spec's Charts table; every chart `title?, description?, data: listOf(record), format?`.
- `ChartFrame({title, description, table: {columns, rows}, children})` renders the same Chart/Table toggle on every chart; the table uses the chart's own fields and `format`.
- Validator: the fields named by `x`, `y` and each `series[].key` exist on the rows; `y`/`series` fields are finite numbers; a `percent` format whose values are all > 1 is flagged ("percent reads fractions; 0.25 means 25%").

- [ ] **Step 1: Failing tests:** `checkRules(charts.apis, {charts: true})` returns `[]`; each chart renders from rows with arbitrary field names; the toggle switches to a table with formatted cells and back; validator messages for a missing field, a non-numeric `y`, and percent-looking values > 1; BarList keeps the 25% tint test.
- [ ] **Step 2–4:** fail, implement, pass. The gallery's Charts group now renders through the Chakra catalog (`defineChakraCatalog({id, extensions: [charts]})`).
- [ ] **Step 5: Commit** `feat(charts)!: charts name their fields; one Chart/Table toggle on every chart`

### Task 9: Basic adapter, retire the old path, gallery, docs

**Files:**
- Create `packages/core/src/basic-adapter/*.tsx`, `createBasicCatalog` in `packages/core/src/create-catalog.ts`.
- Delete `packages/core/src/basic/*`, `packages/core/src/catalog/define.ts`'s `defineCatalog` export (keep `rowsAt`, types), `packages/{data,status,content,forms,navigation}` (whole packages), their entries in root `workspaces`, `release.yml`, `pages.yml`, `sonar-project.properties`, `scripts/check-packages.test.ts`.
- Modify gallery (`src/catalog.ts`, `src/samples.ts`, its tests): groups per family + Charts + Basic; README (root, core, charts), `docs/design.md`, `docs/collections-design.md` (mark superseded), CHANGELOG `Unreleased`.

**Interfaces:** `createBasicCatalog(): WebCatalog<ReactCatalogComponent>` renders `BASIC_CATALOG_ID` through adapters onto the Chakra components (mappings per the spec's Basic adapter section).

- [ ] **Step 1: Failing tests:** move `packages/core/test/{basic,conformance,readme}.test.tsx` onto `createBasicCatalog()`; they must pass unchanged in their assertions. Add: a basic Button `{child, variant: 'primary'}` renders the Chakra Button shell with solid variant; ChoicePicker `mutuallyExclusive` renders a RadioGroup, `displayStyle: 'chips'` renders CheckboxGroup chips; List `direction: 'horizontal'` scrolls; TextField `variant: 'number'` writes numbers.
- [ ] **Step 2–4:** fail, implement, pass. Then `npm install` (lockfile), `npm run build && npm run typecheck && npm run lint && npm test`; open the gallery (`a2ui-chakra-gallery` preview) and confirm every group renders with no new console errors.
- [ ] **Step 5: Commit** `feat!: one Chakra catalog; basic catalog as an adapter; retire the collection packages`

### Task 10: a2ui-agent on the new catalog, prompt size, release prep

**Files (a2ui-agent):** `package.json`, `src/catalog-config.ts`, `src/catalog.ts`, `src/main.tsx`, `server/home.ts`, `server/prompt.ts`, `server/tools.ts` (remove `chart_rows` and `as_percent`), `server/screen-check.ts` (drop chart-shape checks the library's `validate` now covers; keep `@result` checks), `server/index.ts` (repair text names fields), `evals/cases.ts` (component names).

- [ ] **Step 1:** In a2ui-chakra: `npm run build`, `npm pack` each of `packages/core` and `packages/charts` into the scratchpad; in a2ui-agent install the tarballs by path.
- [ ] **Step 2:** Port a2ui-agent (catalog `defineChakraCatalog({id: CATALOG_ID, extensions: [charts], instructions: APP_INSTRUCTIONS})`; welcome screen and prompt examples in the new component shapes). `npm run build` passes.
- [ ] **Step 3:** Start the server; ask the two ranking questions and the trend question; expect screens with no repairs. Run `npm run eval -- --set traps --trials 1`; compare pass rate with the last report in `evals/reports/` (no regression).
- [ ] **Step 4:** Record the full catalog's instruction + schema size (characters and tokens via the API's usage on a one-word turn) in the CHANGELOG entry.
- [ ] **Step 5:** Commit a2ui-agent on a local branch, not pushed (its `package.json` points at tarballs). Bump a2ui-chakra to 0.2.0 (`packages/*/package.json`, gallery, root, `check-packages` test, `VERSION` in `packages/core/src/index.ts`), commit, push. **Stop: ask James to approve the npm release and the deprecation notices.** After the publish, point a2ui-agent at `^0.2.0` and push it.
