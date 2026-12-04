# The Chakra catalog — design

## Why

James wants one Chakra-flavored A2UI catalog that is easy to use and whose components work well together:
**the design and how you interact with the components should be very consistent.** Today's library grew in
batches (the A2UI basic catalog, then data and charts from the analytics demo, then status, content, forms and
navigation), and each batch chose its own conventions. A review of all 54 components found:

- the same idea spelled differently: four tone sets; supporting text called `text`, `description`, `detail`,
  `helperText`; two number-formatting systems (`format` vs `unit`/`suffix`); `@checks` on basic inputs but
  `checks` on forms inputs; labels required on some inputs and optional on others; Modal and Drawer shaped
  differently; some lists bindable and some literal only;
- charts that only accept rows with fixed field names (`label`/`value`), which caused real-model repair loops;
- basic components that fight Chakra: Text has no headings, Button's label is a child component, Card holds one
  child, Row/Column have a fixed gap, Modal has no title;
- duplicates: Insight and Alert, List and Column, Image's avatar variant and Avatar, three overlapping choice
  components;
- seven npm packages when only charts has a heavy dependency.

## Decisions (made with James, 2026-12-04)

1. The A2UI basic catalog is a starting point, not a contract. The Chakra catalog follows only its own rules.
   The protocol stays A2UI's: data binding (`@path`), actions, `@checks`, `@accessibility`, dynamic values,
   functions, message format.
2. The basic catalog stays renderable under its own id, as a thin **adapter** onto the Chakra catalog's
   components (no rendering code of its own).
3. Tone uses Chakra's status words everywhere: `neutral | info | success | warning | error`.
4. The rulebook below applies to every component, with no exceptions.
5. Build approach C: rules as shared code plus a catalog-wide rules test first, then family by family.
6. Everything ships together as 0.2.0 (including Alert and Grid, already on main), so apps break once.

## Goals, non-goals, anti-goals

- **Goals:** one catalog where every component follows the same rules; one-call setup for server and browser;
  the basic catalog still renders; a2ui-agent moved to the new catalog and verified with the real model.
- **Non-goals:** new components beyond those listed (searchable Select, date range, Splitter come later);
  changing the A2UI protocol; a non-Chakra renderer.
- **Anti-goals (a failure even if it works):** a component that breaks a rule because "it's special"; consistency
  that depends on someone remembering it rather than on shared code and the rules test; analytics wording in
  model-facing text; styling a Chakra theme can't override; warning suppressions (`eslint-disable`,
  `@ts-ignore`, Sonar won't-fix); star imports.

## Approaches considered

- **A. One-shot rewrite on a branch.** No coexistence period, but nothing reviewable until the end, and a rule
  mistake surfaces late across every component.
- **B. Family by family on main.** Reviewable as it lands, main stays releasable; consistency depends on each
  family following the rules by hand.
- **C. Rules first, then B (chosen).** The rules become shared code and a test that fails the build when any
  component breaks them, so consistency is enforced now and for components added later. Costs a little up-front
  work before the first component appears.

## The rulebook

### Names: one word per idea

| Prop | Means | Used by |
|---|---|---|
| `title` | the component's heading | Card, Dialog, Drawer, Alert, EmptyState, Fieldset, Timeline/Steps items, Tabs/Accordion items, charts, DataTable, CodeBlock, Audio |
| `description` | supporting text under the title, or helper text under an input | everywhere a second line exists |
| `text` | the content of a component whose whole job is text | Text, Heading, Badge, Link, Blockquote |
| `label` | names an input, a stat, a button, a menu or breadcrumb item, an option | inputs, Stat, Button, Menu, Breadcrumb, options |
| `value` | the current value (inputs, Steps, Pagination) or the headline value (Stat, QrCode) | |
| `items` | repeated things inside one component | Tabs, Accordion, Steps, Timeline, Breadcrumb, Menu, DataList |
| `options` | the choices of a choice input | RadioGroup, Select, SegmentedControl, CheckboxGroup |
| `data` | rows for a table or chart | DataTable, charts |
| `child` / `children` | one content slot / several | |
| `actions` | footer buttons (ids of Buttons) | Card, Dialog, Drawer, EmptyState |
| `action` | what happens on click or after a change | Button, inputs, Pagination, Menu/Breadcrumb items |
| `trigger` | id of the clickable component that opens an overlay | Dialog, Drawer |
| `url` | anything loaded from a URL | Image, Avatar, Video, Audio, Link |
| `icon` | an icon name from the one shared list | Button, Badge, Icon, EmptyState, Menu items |

### Shared values

- `tone`: `neutral | info | success | warning | error`. Rendered as Chakra color palettes gray, blue, green,
  orange, red. Default `neutral` (Alert defaults to `info`).
- `size`: `sm | md | lg`. `gap` uses the same scale.
- `format`: `integer | decimal | currency | percent | compact`, the same set wherever a number is shown.
  `percent` reads a fraction (0.25 → 25%). Currency and locale come from the provider. `unit` and `suffix` are
  removed; a unit goes in a title or axis label.
- `variant` exists only where a component has deliberately different looks (Button: solid/outline/ghost; Progress:
  bar/circle; CheckboxGroup: list/chips).
- `orientation`: `horizontal | vertical` wherever direction is chosen.
- `weight` (added 2026-12-04, James): every component accepts an optional `weight` number. Inside a Row or Column a
  child with a weight grows by that factor (weight 2 takes twice the space of weight 1); elsewhere it is ignored.
  It comes from one shared schema, as in A2UI's basic catalog.

### Prop order (added 2026-12-04, final review)

Agents may call a component positionally (`@a2ui/agent`'s Express format maps arguments to props in schema key
order), so key order is API. **Required props come first, optional props follow, and `weight` is always last.**
`defineInput` and `defineContainer` place props this way, and the rules test fails a component whose required prop
follows an optional one. Button keeps `action` second (`label, action?, ...`), which the rule allows. The prop lists
below are in this order.

### Data

- Every `items`, `options` and `data` prop is either a literal array or `{"@path": ...}` read from the data model.
  Malformed entries are skipped, never thrown on.
- Charts and tables name the fields they read: `x` for categories, time or slice names; `y` for the single number
  field; `series: [{key, label}]` for several number fields; DataTable `columns: [{key, label, align?, format?}]`.
  No component requires fixed field names.

### Inputs all work alike

Every input takes `label` (required), `value` (bound; written back on change), then any required props of its own
(Slider's `max`, a choice input's `options`), then `description?`, `disabled?`, `@checks?`, `@accessibility?`, and
an optional `action` that fires after each change (write, then send), then its own optional props. Every
input renders the same way: label above, helper text (`description`) below, and the first check error replaces the
helper text while the input is invalid.

### Containers share one shape

Card takes `child, title?, description?, actions?`. Dialog and Drawer add `trigger` and make `title` required (it is
the overlay's accessible name), so they take `trigger, title, child, description?, actions?`. EmptyState takes
`title, description?, icon?, actions?`.

### Looks

Spacing, radii and type come from the Chakra theme. Each component has one look unless it has a `variant`. Every
Card uses the outline style; Heading levels follow the theme's type scale.

## Rules as code (built first)

One module in core, used by every component:

- `TONE`, `SIZE`, `FORMAT`, `ORIENTATION` zod enums, defined once and imported by every API.
- A `listOf(itemSchema)` helper for `items`/`options`/`data`: literal array or binding, and the runtime reader
  that skips malformed entries.
- A field shell for inputs (label, description, error, `@checks` → invalid state, write-back, then `action`).
- A container shell for title/description/child/actions.
- The formatter extended to the five `format` values.

**The rules test** runs over every component API in the catalog and fails the build when:

- an input lacks a required `label`, a bound `value`, `@checks`, `@accessibility` or optional `action`;
- a `tone`, `size`, `format` or `orientation` prop is not the shared enum (by identity);
- a banned synonym appears as a prop name: `text` outside the text components, `detail`, `helperText`, `legend`,
  `caption`, `cite`, `src`, `rows`, `steps`, `tabs`, `content`, `unit`, `suffix`, `checks`, `accessibility`;
- an `items`/`options`/`data` prop isn't built with `listOf`;
- a chart reads data without naming its fields (`x` plus `y` or `series`);
- model-facing text uses analytics or SQL terms, or a describe text is missing.

## Components

### Layout

| Component | Props |
|---|---|
| Row | `children, gap?, align?, justify?` |
| Column | `children, gap?, align?, justify?` |
| Grid | `children, columns?: 2–4, gap?` |
| Card | `child, title?, description?, actions?` |
| Tabs | `items: [{title, child}]` |
| Accordion | `items: [{title, child}], multiple?` |
| Divider | `orientation?` |

List is dropped (Row and Column template over data lists).

### Text and media

| Component | Props |
|---|---|
| Heading | `text, level?: 1–3` |
| Text | `text, size?, tone?` (markdown) |
| Link | `text, url` (http, https, mailto only) |
| Blockquote | `text, source?` |
| CodeBlock | `code, language?, title?` |
| Image | `url, alt, fit?, size?` |
| Avatar | `name, url?, size?` |
| Icon | `name, size?, tone?` |
| QrCode | `value, size?` |
| Video | `url, poster?` |
| Audio | `url, title?` |
| DataList | `items: [{label, value}], orientation?` |

### Inputs and actions

| Component | Adds to the input props |
|---|---|
| TextField | `value: string, placeholder?, type?: text\|email\|password\|multiline` |
| NumberInput | `value: number, min?, max?, step?, format?` |
| Slider | `value: number, max, min?, step?, showValue?` |
| DateTimeInput | `value: string, type?: date\|time\|datetime, min?, max?` |
| Checkbox | `value: boolean` |
| Switch | `value: boolean` |
| PinInput | `value: string, length?, mask?` |
| Rating | `value: number, count?` |
| TagsInput | `value: string[], placeholder?, max?` |
| RadioGroup | `value: string, options` (one, few, all visible) |
| Select | `value: string, options, placeholder?` (one, long list) |
| SegmentedControl | `value: string, options` (2–5 views or modes) |
| CheckboxGroup | `value: string[], options, variant?: list\|chips` |

Options are `[{label, value, description?}]`. Also: **Fieldset** `title, children, description?, disabled?`;
**Button** `label, action?, icon?, variant?, tone?, size?, disabled?`; **Menu** `label, items: [{label, icon?,
tone?, action}]`.

### Overlays and navigation

| Component | Props |
|---|---|
| Dialog | `trigger, title, child, description?, actions?` |
| Drawer | `trigger, title, child, description?, actions?, placement?: start\|end\|bottom` |
| Breadcrumb | `items: [{label, action?}]` (last item is the current page) |
| Pagination | `value` (page, written back), `total, pageSize?, action?` |

### Status

| Component | Props |
|---|---|
| Badge | `text, tone?, icon?` |
| Alert | `title, description?, tone?` |
| Progress | `label?, value?, max?, tone?, variant?: bar\|circle, showValue?` |
| Steps | `items: [{title, description?}], value` (current step) |
| Timeline | `items: [{title, description?, time?, tone?}]` |
| EmptyState | `title, description?, icon?, actions?` |

### Data

| Component | Props |
|---|---|
| Stat | `label, value, format?, description?, change?, trend?: up\|down\|flat, tone?` |
| DataTable | `data, columns: [{key, label, align?, format?}], title?, highlightRow?` |

Insight is removed; Alert covers it.

### Charts (`@jwcarman/a2ui-chakra-charts`)

All take `data`, then their required fields, then `title?, description?`, their optional fields and `format?`.

Every chart has the same **Chart / Table** toggle in the same place (decided with James): the viewer can always see
the numbers behind a chart, and the table uses the chart's own fields and `format`. The bar↔donut and line↔area
swaps are removed; choosing the chart type is the agent's job.

| Component | Fields |
|---|---|
| BarChart | `x, series, stacked?, orientation?` |
| DonutChart | `x, y` |
| LineChart | `x, series, normalize?` |
| AreaChart | `x, series, stacked?` |
| BarList | `x, y` |
| BarSegment | `x, y` |
| ScatterChart | `x, y, pointLabel?, xFormat?` (`format` applies to y) |
| RadarChart | `x, series` |
| Sparkline | `y, tone?` |

## Packaging and setup

- `@jwcarman/a2ui-chakra`: the whole Chakra catalog (every family above except charts), the provider, theme, the
  basic adapter, testing helpers. Entry points: `.` (React), `./catalog` (React-free), `./testing`.
- `@jwcarman/a2ui-chakra-charts`: the charts, the only part that needs Recharts.
- The five Chakra-only collection packages (data, status, content, forms, navigation) are retired: no 0.2.0, an npm
  deprecation notice pointing at `@jwcarman/a2ui-chakra` (James runs or approves that).

Setup, one definition shared by server and browser:

```ts
// catalog.ts (React-free)
import {defineChakraCatalog} from '@jwcarman/a2ui-chakra/catalog';
import {charts} from '@jwcarman/a2ui-chakra-charts/catalog';
export const catalogDef = defineChakraCatalog({id: 'https://myapp.example/catalog/v1', extensions: [charts]});

// browser
import {createChakraCatalog} from '@jwcarman/a2ui-chakra';
import {chartsUi} from '@jwcarman/a2ui-chakra-charts';
const catalog = createChakraCatalog(catalogDef, [chartsUi]);
```

`defineChakraCatalog` returns the same shape as today's `defineCatalog`, including a combined `validate` over
every included family and extension. The surface checks are rewritten to the field rule: the fields named by
`x`, `y`, `series` and DataTable `columns` exist on the rows, and `y`/`series` fields are numbers. a2ui-agent's
repair loop depends on these messages.

All families are included by default; `exclude: ['overlays', ...]` leaves families out to shrink the prompt.
`extensions` is how charts (or an app's own components) join. The catalog's instructions are one conventions
paragraph (tone, format, data binding) followed by one short paragraph per included family. The basic catalog's
functions (formatting, `required` and the other checks) are kept; its components and instructions are not.

The basic catalog: `createBasicCatalog()` renders `BASIC_CATALOG_ID` through the adapters. An app may register both
catalogs with its `MessageProcessor`.

## Basic adapter

Each of the 18 basic components maps its props to a Chakra catalog component. Notable mappings: Button
`{child, variant: primary|borderless|default}` renders our Button's shell with the child inside and variant
solid/ghost/outline; ChoicePicker maps to RadioGroup or CheckboxGroup by `variant`, chips to CheckboxGroup's chips;
List maps to Column, or to a horizontally scrolling Row for `direction: horizontal`; Modal maps to Dialog without a
title; Text `variant: caption` maps to Text `size: sm`; TextField `variant: number` maps to NumberInput. The
existing basic conformance tests move to the adapter and must keep passing.

## Build order

0. **Verified 2026-12-04:** `basicCatalog.derive` builds a catalog with only our components plus the basic
   functions (no basic components). A check rule binds into `isValid`/`validationErrors` whether the schema
   declares `checks` or `@checks` and whichever the message sends, so the rule is simply to declare `@checks` and
   `@accessibility` (A2UI's wire names) so the model sees one spelling.
1. Rules as code and the rules test; `defineChakraCatalog` and `createChakraCatalog` skeletons; formatter.
2. Layout, text and media.
3. Inputs and actions.
4. Overlays and navigation.
5. Status and data.
6. Charts.
7. Basic adapter; retire the old collections; gallery regrouped by family plus a Basic group; READMEs, design docs,
   CHANGELOG.
8. a2ui-agent: move to the new catalog, update its prompt, repair text and `chart_rows` wording to the new field
   rule, run the trap evals and a real-model check; measure the full catalog's prompt size.
9. Release 0.2.0 (James approves the publish).

Each step lands on main with tests green; the old components keep working until step 7.

**Coexistence (steps 1–6).** The new components are new code in core, reachable only through
`defineChakraCatalog`, which contains no basic components, so no name clashes with `defineCatalog` or the old
packages. The old `defineCatalog`, basic implementations and collection packages are untouched until step 7. The
gallery gains one group per new family as it lands, next to the old groups. main stays releasable as 0.1.x patches
until step 7.

**a2ui-agent before publishing (step 8).** The real-model check runs against locally packed tarballs (`npm pack`,
installed by path), not a prerelease on npm. After the 0.2.0 publish, a2ui-agent switches to `^0.2.0`.

## Quality bar

- The rules test passes over the whole catalog, including charts and the basic adapter's targets.
- Every component has samples (at least two), render tests, behaviour tests for inputs (write-back, validation
  errors, action after change) and actions (context), and a malformed-data test.
- `npm run build`, `typecheck`, `lint`, `test` pass; SonarCloud reports no new issues; the gallery renders every
  sample with no console errors.

## Calls I made (correct any)

- Retired packages get a deprecation notice rather than a final release.
- `percent` reads fractions; `decimal` shows up to two places; `currency` shows whole units, as today.
- Alert defaults to `info`, every other tone to `neutral`.
- `exclude` names families rather than components.
- a2ui-agent's migration is part of this work (it is the only consumer and the real-model check).

## Left to the builder

Exact describe and instruction wording within the rules; Chakra sub-component choices; spacing values within the
theme; extra samples; the internal file layout of core.
