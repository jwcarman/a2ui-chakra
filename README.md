# a2ui-chakra

[![CI](https://github.com/jwcarman/a2ui-chakra/actions/workflows/ci.yml/badge.svg)](https://github.com/jwcarman/a2ui-chakra/actions/workflows/ci.yml)
[![npm @jwcarman/a2ui-chakra](https://img.shields.io/npm/v/@jwcarman/a2ui-chakra?label=%40jwcarman%2Fa2ui-chakra)](https://www.npmjs.com/package/@jwcarman/a2ui-chakra)
[![npm @jwcarman/a2ui-chakra-charts](https://img.shields.io/npm/v/@jwcarman/a2ui-chakra-charts?label=%40jwcarman%2Fa2ui-chakra-charts)](https://www.npmjs.com/package/@jwcarman/a2ui-chakra-charts)
[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)
[![Gallery](https://img.shields.io/badge/gallery-live-teal)](https://jwcarman.github.io/a2ui-chakra/)

[![Maintainability Rating](https://sonarcloud.io/api/project_badges/measure?project=jwcarman_a2ui-chakra&metric=sqale_rating)](https://sonarcloud.io/summary/new_code?id=jwcarman_a2ui-chakra)
[![Reliability Rating](https://sonarcloud.io/api/project_badges/measure?project=jwcarman_a2ui-chakra&metric=reliability_rating)](https://sonarcloud.io/summary/new_code?id=jwcarman_a2ui-chakra)
[![Security Rating](https://sonarcloud.io/api/project_badges/measure?project=jwcarman_a2ui-chakra&metric=security_rating)](https://sonarcloud.io/summary/new_code?id=jwcarman_a2ui-chakra)
[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=jwcarman_a2ui-chakra&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=jwcarman_a2ui-chakra)
[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=jwcarman_a2ui-chakra&metric=coverage)](https://sonarcloud.io/summary/new_code?id=jwcarman_a2ui-chakra)

A [Chakra UI](https://chakra-ui.com) renderer for [A2UI](https://a2ui.org) v1.0. One Chakra catalog whose components
follow one set of rules (the same prop names, tones, sizes, number formats and data binding everywhere), plus the
stock A2UI basic catalog, which still renders through adapters onto the same Chakra components.

| Package | What it is |
|---|---|
| `@jwcarman/a2ui-chakra` | The Chakra catalog (layout, text, inputs, overlays, navigation, status and data families), `A2uiChakraProvider`, `createA2uiSystem`, `defineChakraCatalog`, `createChakraCatalog`, `createBasicCatalog` |
| `@jwcarman/a2ui-chakra-charts` | The charts extension: BarChart, DonutChart, LineChart, AreaChart, BarList, BarSegment, ScatterChart, RadarChart, Sparkline (the only part that needs Recharts) |

The collection packages `@jwcarman/a2ui-chakra-data`, `-status`, `-content`, `-forms` and `-navigation` are retired:
their components are in the Chakra catalog.

Live gallery: <https://jwcarman.github.io/a2ui-chakra/>

## Quick start

```sh
npm install @jwcarman/a2ui-chakra @a2ui/react @a2ui/web_core @chakra-ui/react @emotion/react react-icons zod
```

An A2UI surface draws from exactly one catalog, named by an id. Your app names it; the browser and the agent server
build it from the same definition, so they cannot drift.

```ts
// catalog.ts: shared by the browser and the agent server (React-free)
import {defineChakraCatalog} from '@jwcarman/a2ui-chakra/catalog';

export const catalogDef = defineChakraCatalog({id: 'https://myapp.example/catalog/v1'});
```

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

Feed agent messages to `processor.processMessages(...)`; each surface it creates appears in
`processor.model.surfacesMap`. Mount `A2uiChakraProvider` once, above every surface. It mounts its own
`ChakraProvider`, so an app that already has a Chakra setup should pass its own system with `system={theirSystem}`.
Light and dark mode are the app's concern (Chakra's color mode, e.g. via next-themes, as the gallery does); the components
follow Chakra's semantic tokens.

Text is Markdown, rendered by an app-supplied renderer exactly as with the stock catalog: wrap the surface in
`MarkdownContext.Provider` from `@a2ui/react` (for example with `renderMarkdown` from `@a2ui/markdown-it`).

## The Chakra catalog

`defineChakraCatalog({id, excludeFamilies?, excludeComponents?, extensions?, instructions?})` includes every family unless
`excludeFamilies` leaves some out (`'layout' | 'text' | 'inputs' | 'overlays' | 'navigation' | 'status' | 'data'`) to shrink
the prompt. `excludeComponents` leaves single components out by name (`['DataTable']`), with their guidance line and
their surface checks, so an extension can bring its own component of that name; naming a component no family defines
throws. `extensions` is how charts, or an app's own components, join. The definition carries the agent instructions (one
conventions paragraph, then one per family and extension), a combined `validate` and the derived `catalog`. It keeps
the basic catalog's functions (formatting, `required` and the other checks), not its components.

Agent server (imports only `./catalog` entry points, never React). `@a2ui/agent` is the A2UI agent SDK:

```ts
import {A2uiGenerator, CatalogConfig} from '@a2ui/agent';

new A2uiGenerator([new CatalogConfig(catalogDef.catalog)]);
catalogDef.validate(components, dataModel);   // the field checks of tables and charts, a Form's submit id; returns problem strings
```

### Showing a component only when the data says so

Every component takes `visible`. `false` leaves it, and everything inside it, off the screen; a weighted Row or Column
child leaves no space behind. Bind it to a path (`{"@path": "/order/canCancel"}`) or a function such as `not` and it
follows the data; a bound path that holds nothing hides it, so a button never flashes up before its data arrives.
Hiding is only presentation: a hidden input keeps its value in the data model, and checks that read that value still
apply. Chakra's own `hideFrom`/`hideBelow` hide by screen size, which is the app's choice, not the agent's, so they are
not part of the catalog.

### Charts

```ts
// catalog.ts
import {defineChakraCatalog} from '@jwcarman/a2ui-chakra/catalog';
import {charts} from '@jwcarman/a2ui-chakra-charts/catalog';
export const catalogDef = defineChakraCatalog({id: 'https://myapp.example/catalog/v1', extensions: [charts]});

// browser
import {createChakraCatalog} from '@jwcarman/a2ui-chakra';
import {chartsUi} from '@jwcarman/a2ui-chakra-charts';
const catalog = createChakraCatalog(catalogDef, [chartsUi]);
```

`createChakraCatalog` pairs each extension component with its implementation and throws if one is missing.
`defineChakraCatalog` throws, naming both, if two families or extensions define the same component.

## The basic catalog

`createBasicCatalog()` renders the stock A2UI basic catalog under its own id (`BASIC_CATALOG_ID`): its 18 components,
instructions and functions, so an agent that speaks the basic catalog works unchanged. Each basic component is an
adapter onto a Chakra catalog component, so both catalogs look and behave the same. For example Button renders the
Chakra Button with its child inside (`primary` is solid, `borderless` ghost, the default outline); ChoicePicker is a
RadioGroup or a CheckboxGroup (chips are CheckboxGroup's chips); a horizontal List is a Row that scrolls; Modal is a
Dialog without a title; `TextField` with `variant: "number"` is a NumberInput and writes numbers. Register it beside a
Chakra catalog to render surfaces written for either:

```ts
new MessageProcessor<ReactCatalogComponent>([createChakraCatalog(catalogDef), createBasicCatalog()], onAction);
```

## Theming

Theming is Chakra theming. Components use only semantic tokens, the inherited `colorPalette` and theme context.

```tsx
const mySystem = createA2uiSystem({theme: {tokens: {fonts: {body: {value: 'Inter, sans-serif'}}}}});

<A2uiChakraProvider accent="teal" system={mySystem} locale="en-GB" currency="GBP" chartColors={CHART_COLORS} icons={ICONS}>
```

- `accent`: the Chakra palette behind primary buttons, selected tabs and focus rings.
- `system`: your own Chakra system. `createA2uiSystem(overrides)` is Chakra's `defaultConfig` plus your overrides.
- `locale` / `currency`: number formatting goes through `Intl.NumberFormat` (default: the browser locale, `USD`).
  Every `format` prop is `integer`, `decimal`, `currency`, `percent` (a fraction: 0.25 is 25%) or `compact`.
  Stat, DataTable columns, DataList items and every chart also take `money` (see below).
- `currencyDigits`: decimal places by currency code (`{HUF: 2, JPY: 0}`). It is used before `Intl`, which disagrees with
  ISO 4217 for HUF, COP, IDR and some others.
- `phone`: `{northAmerican?, message?}`. A ten-digit number is read as North American (+1) unless `northAmerican` is
  false; `message` replaces the built-in phone message.
- `messages`: `{email?, url?, amount?}` replace the built-in messages of the email, url and money checks.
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

## Adding components

An app adds its own components as an extension: a `Collection` (`{name, apis, instructions?, validate?}`, zod APIs
with model-facing `.describe()` text) passed to `defineChakraCatalog({extensions})`, and a `CollectionUi`
(`{name, implementations}`, matched by name) passed to `createChakraCatalog`. `checkRules` from
`@jwcarman/a2ui-chakra/testing` checks an extension's APIs against the catalog's rules; the charts package is the
worked example. Spread `COMMON` at the end of each schema for the shared `visible` and `weight`; `createChakraCatalog`
applies `visible` around every implementation, so a component's own view never reads it. Build each implementation with
`createComponentImplementation` from `@a2ui/react`: `createChakraCatalog` wraps its node view, and throws for one
without. An extension may not take the name of an included family.

A view reads its own component through hooks, never the deprecated `context` prop:

- `useComponentNode()` is the component's node: its `componentId`, its data scope (`dataPath`) and its resolved props.
- `useBoundPath(prop?)` is the absolute data-model path `prop` (`value` by default) is bound to, or undefined.
- `useSendItemAction()` sends the action of an entry in a list prop (a menu item, a row action), resolved at the
  component's row and sent with its id, as the binder sends a Button's.
- `useHostedField()` is what an `A2uiFormProvider` says about the input: its path, rules, current error and `clear`.

The helpers the charts package uses are there for any extension: `toText`, `keyed`, `readList`, `paletteFor`,
`axisLabel`, `useFormatter` and `useA2uiTheme`.

An extension input looks and behaves like the catalog's own when it is built from the same parts:

- `defineInput(name, value, extra, describe)` from `@jwcarman/a2ui-chakra/catalog` gives it the shared input props.
- `InputShell` lays it out (label, control, description) and shows the first failing `@checks` message in place of the
  description. Put a Chakra control (`Input`, `NumberInput.Root`, ...) inside it: the control reads the field
  `InputShell` sets up, which is how the label, the invalid state and the disabled state reach it. Pass the ref it
  hands its children (the `accessibilityRef`) to the control. An `A2uiFormProvider`'s rules and errors reach it without
  anything passed on: `createChakraCatalog` gives every implementation its node, and the shell finds the field by it.
- `useInputValue(props)` returns the bound `value` and a `write(next)` that sets it, then sends the input's
  `action`.
- `useDisabled(props.disabled)` is true when the input is disabled or sits in a disabled `Fieldset`.

`useCloseOverlay()` closes the Dialog or Drawer a component is inside (undefined outside one), for a component such as
a form that closes its Dialog once its command succeeds. It sends nothing to the agent.

## Form rules and errors from the app

A form library or a contract outside the surface can give its inputs rules and errors with `A2uiFormProvider`, keyed by
the absolute data-model path each input's `value` is bound to (a field in a template resolves against its row, so a
`qty` field in the fourth item is `/items/3/qty`; a literal value is never asked about):

```tsx
<A2uiFormProvider rulesFor={path => contract.rulesFor(path)} errors={errors} clearError={path => drop(path)}>
  <A2uiSurface surface={surface} />
</A2uiFormProvider>
```

- `rulesFor(path)` returns the field's fixed rules, `{required?, maxLength?, validate?}`, or undefined. `required`
  shows Chakra's indicator on the label and sets `aria-required` on the control; `maxLength` caps a TextField;
  `validate(value)` returns a message or undefined, and runs once the user has left the field once.
- `errors` holds the current errors by path: the server's, or the app's own check at submit. Each shows until the user
  edits its field, which calls `clearError(path)`.

A field shows one message at a time: the error from `errors`, then a parse error (MoneyInput), then `validate`'s, then
its built-in message (those three once the field has been left once), then its first failing `@checks`.
Without an `A2uiFormProvider` nothing changes. Every input in the catalog, and an extension input built as above, takes part.

### Submitting, and closing a Dialog when it worked

A `Form` is a real `<form>`: `{"component": "Form", "submit": "save", "child": "fields", "actions": ["cancel", "save"]}`.
Its `submit` Button must be inside it, among its `actions` or under its `child` (`validate` reports one that is not;
in a Dialog, put the buttons in the Form's actions, not the Dialog's). It is the form's only submit button, so Enter in a one-line field presses it, as in any HTML form (never in
a multiline TextField, a Select, or a TagsInput, which takes Enter for a new tag). The press is the Button's own: its
action is sent through the app's action handler as usual, and its `@checks` still hold it back.

Submitting is the action handler's job, not the renderer's. Every `event` action reaches the `MessageProcessor`'s
handler with its `surfaceId`, `sourceComponentId` and resolved context; on the submit's event the app checks the
values, fills the `A2uiFormProvider`'s `errors` and sends nothing when they fail, or sends the command and puts the
server's field errors in `errors`.

A Dialog or Drawer whose `open` is bound to a path (`"open": {"@path": "/ui/invite"}`; a function cannot be written, so it must be a path) opens and closes when the path
changes, and writes the path when the user opens or closes it. While bound, pressing one of its actions does not close
it: the app writes `false` once the command succeeded, and leaves it open, with the field errors showing, when it
failed. Unbound, an overlay opens from its trigger and closes after an action, as before.

## Money, phone, email and URL

### Money

Money is stored as `{"minorUnits": 123450, "currency": "USD"}`, an integer count of the smallest unit, so no rounding
ever happens in the data model. The format follows the stored shape: a plain number is `currency` (it takes the
provider's currency), and a `{minorUnits, currency}` value is `money` (it uses its own currency). `currency` shows cents
only when there are some (`$1,235`, `$1,234.50`); `money` always shows the currency's own digits.

- `format: "money"` is accepted by Stat, by DataTable columns, by DataList items and by every chart (the `CHART_FORMAT`
  enum). A chart plots money in major units and labels it with its currency; mixing currencies in one chart is reported.
- Validators (`catalogDef.validate`) report a money or currency value in the wrong shape in a Stat, a DataTable or a
  chart, and a chart that mixes currencies.
- `MoneyInput` edits one money value. Its `value` is bound to `{minorUnits, currency}` or null. The currency is the
  value's own, else the last one the field held, else the `currency` prop, else the provider's. `min` and `max` are in
  minor units; leave `min` out where the app's own rules (through `A2uiFormProvider`) already check the amount.
  Typing is read with the locale's marks: a thousands separator only between groups of digits, a currency symbol only
  at the start or end. An empty field and text that is not an amount both write null (the latter also shows an error).
  A bound value that is not money (a lowercase currency, a bare number) is never read as an amount: the field shows the
  amount message until one is typed. Numeric `@checks` bind to the minor units: `{"@path": "/price/minorUnits"}`.

```json
{"component": "MoneyInput", "id": "price", "label": "Price", "value": {"@path": "/price"}, "currency": "USD", "min": 0}
```

### Phone, email and URL

DataTable columns and DataList items take `phone`, `email` and `url` as a `format`: a phone shows as a `tel:` link, an
email as `mailto:`, and a URL as a link that opens in a new tab (only `http` and `https` are linked; anything else is
text). DataList items take `format`, and their `value` can now be bound.

TextField takes `type: "tel" | "email" | "url"` with built-in checks and canonical writes: a phone is written as E.164
(`+16145550142`) and shown as `(614) 555-0142` after blur, an email or URL is written trimmed. The rules are
roux's: ten digits are North American, any other number needs `+` and a country code; an email must match roux's
pattern; a URL must be http or https.

### Built-in messages and Forms

A built-in message shows once the field has been left once. Inside a Form, submit and Enter are held while any enabled
input shows a built-in or parse error, and focus moves to the first one, selecting the Tab it is on and opening the
Accordion section it is in first (each panel around it too); a held submit also starts the app's own `validate` on that
field. A field shows one message at a time, in this order: the host's error, a parse error (MoneyInput), the host's
`validate`, the built-in message, then `@checks`.

### For extension authors

`InputShell` takes `builtInError` and `parseError`, the two messages above, so an extension input takes part in the same
order and in the Form's hold. `ValueCell` renders a value in any `format`. The helpers are exported from
`@jwcarman/a2ui-chakra`: `formatMoney`, `parseAmount`, `isMoney`, `digitsOf`, `toE164`, `phoneDisplay`, `isEmail`,
`isWebUrl`, and the types `Money` and `ValueFormat`. The format enums `STAT_FORMAT`, `CHART_FORMAT`, `VALUE_FORMAT` and
`MONEY_SCHEMA` are React-free and live in `@jwcarman/a2ui-chakra/catalog`.

### Known gap: DataList values in a derived data-model schema

Stat, DataTable columns, the charts' rows, TextField and MoneyInput say what their bound paths hold
(`com_jwcarman_valueSchema`), so a server deriving a surface's data-model schema with `@jwcarman/a2ui-surface-schema`
gets money as `MONEY_SCHEMA` and phone, email and URL as strings. A binding inside a DataList item
(`{"label": "Total", "value": {"@path": "/order/total"}, "format": "money"}`) is not: the extension (0.3.0) cannot
annotate a binding inside a literal array item, and leaves the path out of the derived schema. Until it can, type those
paths on the server.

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
