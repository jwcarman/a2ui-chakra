# Changelog

## Unreleased

- **The catalog an agent reads is about half the size.** `toJson` used to write every shared schema out in full at
  every prop that used it: `visible`'s description 59 times, a whole `Action` union on every input. Shared schemas are now
  written once under `$defs` (`Visible`, `Weight`) or as references to A2UI's common types (`DynamicString`, `Action`,
  `CheckRule` and the rest), with each prop keeping its own description. The full catalog with charts drops from about
  86,000 tokens to about 48,000 as pretty-printed JSON, and from about 53,000 to about 28,000 minified. Each component
  also now carries its own description, which the old output left out. Validation does not change: every schema checks
  exactly what it did. Unions are written as `oneOf` and fixed choices as `const`s, as A2UI's own catalogs are.
  `CommonSchemas` is now exported from `@jwcarman/a2ui-chakra/catalog`: an extension that builds its props from it gets
  the same references.
- **DateTimeInput's date is a calendar.** A date (the default type) is now Chakra's DatePicker rather than the
  browser's date box: shown and typed in the provider's `locale` (or the browser's), picked from a calendar, cleared
  with a button. Its props and value (`YYYY-MM-DD`) do not change. It is always shown in the Gregorian calendar, in the locale's own digits. Typed text is written only when it is a real date between `min` and `max` (a two-digit year is the one nearest today: `77` is 1977);
  anything else writes nothing and the chosen date comes back. Enter still submits a Form. In a Dialog or Drawer the
  calendar opens inside it. A time, and a date and time, are as before. `@internationalized/date` is a new dependency.

## 0.6.0

- **Select can be searched.** It is now Chakra's combobox rather than the browser's dropdown: typing filters the options
  by label, a clear button empties the choice (writing `""`), and Enter picks the highlighted option and still never
  submits a Form. Its props and value do not change. Options may be `inactive`: not offered, but shown, marked, when
  already chosen.
- **MultiSelect** picks several of many choices into an array of strings, in the order chosen. The chosen ones show as
  chips above a search box, each with a remove button; `max` limits how many. The provider's `messages` gain
  `noMatches`, `remove`, `inactive` and `maxChoices`. Asked for by roux.
- **`OverlayContentContext`.** In the catalog's Dialog and Drawer, the lists of a Select, MultiSelect and Menu now open
  inside the overlay rather than in the page's body. An app that shows surfaces in its own Chakra Dialog or Drawer
  provides its content through the new `OverlayContentContext` to get the same.

## 0.5.0

- **Breaking: `accent` is gone; components follow the app's own palette** (#10, #11). `A2uiChakraProvider` no longer
  takes `accent` or wraps surfaces in a blue `colorPalette`, and `A2uiTheme` has no `accent`. Components take the app's
  `colorPalette`, as any Chakra component does, so an app that sets one on `html` gets it everywhere, dialogs, drawers
  and menus included. To upgrade, replace `accent="teal"` with a system that sets it:
  `createA2uiSystem({globalCss: {html: {colorPalette: 'teal'}}})`. An app that sets no palette now gets Chakra's
  default, gray, where it had blue. The default `chartColors` stay a fixed list starting with blue, so a gray app's
  charts are not black; to lead with the app's palette, pass `chartColors` starting with `colorPalette.solid`.
- **Value formats for tables and fact lists.** DataTable columns and DataList items take `date`, `dateTime`, `time`,
  `badge`, `list` and `boolean` as a `format`. Dates and times follow the provider's `locale` and `timeZone` (an instant
  shows in the provider's zone, which also answers the `formatDate` mismatch noted for 0.4.0); a value a format cannot
  read is shown as it is. `list` joins an array with commas, and `boolean` shows the provider's new `messages.yes` and
  `messages.no` (default "Yes" and "No"). Asked for by roux.
- **`labels` and `tones`.** A column or fact maps values to display text (`labels`, with `badge` or no format) and
  badge values to tones (`tones`, with `badge`). `catalogDef.validate` reports one given with a format it does not apply
  to.
- **`emptyText`.** A column or fact shows it, muted, for an empty value (null, `""`, an empty list, a number that is
  not finite). A DataList item with an empty value, including `""`, is now left out unless it has `emptyText`, and
  `catalogDef.validate` no longer reports items with empty values. The DataList `/items/*/value` annotation is now nullable.
- **Charts colour a series by meaning.** A series of a BarChart, AreaChart, LineChart or RadarChart may take a `tone`
  (e.g. `"success"` for won, `"error"` for lost); series without one take the next chart colour.
- **Charts with no rows say so.** In place of empty axes, every chart shows its new `emptyText`, else the provider's new
  `messages.noData` (default "No data yet"), with no Chart/Table toggle. A chart whose data is not bound yet still shows
  its loading placeholder.
- **Bar charts look tidier.** Only a bar's far end is rounded, and in a stack only the top segment, so bars meet the
  baseline square; every category is labelled, however many there are.
- **Value axes take round steps** (#6): ticks are 1, 2, 2.5 or 5 times a power of ten, about five of them, and whole
  numbers under the `integer` format, so labels no longer repeat or land on odd decimals.
- **Chart legends follow the series order** (#7), not the alphabet.
- **Inputs in a Row share the row** (#8). Every input in a Row grows from nothing by its `weight`, an unweighted one
  by 1, so a `weight` compares with the inputs beside it: weight 2 next to two unweighted inputs is twice as wide as each.
  Each is at least as wide as a Grid column (or the row, when narrower) and wraps onto the next line below that, instead
  of filling the line so that inputs stack. Buttons keep their own width. A Checkbox or Switch in such a row sits level
  with the input boxes.
- **NumberInput and Slider fill their field**, as a text box does. A NumberInput kept its own width, leaving a gap in a
  Row, and a Slider's track collapsed to nothing.
- **Weighted children fill their share of a Row.** Cards side by side with different weights are now as tall as each
  other, as unweighted ones already were; a Row aligned to `start`, `center` or `end` still leaves each its own height.
  Found by roux.
- **Action rows sit on the right** (#9). The actions of a Form, Card, Dialog and Drawer are right-aligned, in the order
  given. The new `FormExtraActionsContext` lets an app put its own buttons, such as its dialog's Cancel, in a Form's
  action row, before the Form's own.
- **For extension authors:** `VALUE_FORMAT`, from `@jwcarman/a2ui-chakra/catalog`, now includes the new formats, and
  `ValueCell` takes `labels`, `tones` and `emptyText`. The `ValueFormat` type and `A2uiTheme['messages']` (now with
  `yes`, `no` and `noData`) are wider, so an exhaustive `switch` over `ValueFormat` in your code needs the new cases.

## 0.4.0

- **Conditional choices.** Every component-level `tone` and Stat's `trend` take a literal (as before) or a list of
  `{"if", "then"}` rules, read in order: the first rule whose `if` is true (a rule with no `if` always matches) gives the
  value, and none matching leaves the prop as if it were left out. `if` is a data-bound boolean, read as `visible` and
  `disabled` are. An agent can now colour a Stat or an Alert by the data. Asked for by roux.
- **Card takes a `tone`** (a coloured border, a literal or rules) and **`actionsPlacement: "header"`**, which puts the
  Card's actions in its header beside the title. Asked for by roux.
- **Instant datetimes.** `defineChakraCatalog({dateTime: "instant"})` makes DateTimeInput's date and time a UTC instant,
  described to the agent and annotated as JSON Schema `date-time`. The new `<A2uiChakraProvider timeZone>` prop chooses
  the wall clock it is shown and typed in. A time that does not exist in that zone (the clock jumps forward) moves
  forward; a time that happens twice (the clock falls back) takes the earlier instant. Without the option nothing
  changes. Values already stored without a zone fail the `date-time` annotation until they are edited. The basic
  `formatDate` shows an instant in the offset it was written with (a `Z` value shows in UTC), not the provider's zone;
  see the formats guide. Asked for by roux.
- **For extension authors:** `conditional(choice)` builds a prop that takes a value or if/then rules, and `resolveChoice`
  reads one. `checkRules` now requires `conditional(TONE)` for an extension's component-level `tone`; a plain `TONE`
  there is reported. `ContainerShell` takes `actionsPlacement`; `paletteFor` and `toneFg` accept a conditional; new
  exports `isConditionalOf`, `DateTimeMode`, `resolveChoice` and `conditional`; `ChakraCatalogDefinition.dateTime` is
  optional (absent means local).
- **Installs beside zod 4.** zod 3 is now a dependency of both packages rather than a peer, as it is of
  `@a2ui/web_core`, so an app on zod 4 installs them without `--legacy-peer-deps`. npm then gives each package its own
  zod 3, so the catalog no longer uses `instanceof` to look inside a schema: it reads the schema's type name, which every
  zod 3 copy shares. An app on zod 4 builds extension schemas with `zod/v3`. Reported by roux.
- **BarSegment shows its values in the chart's format.** The values over the bar and the hover tooltip showed the drawn
  number (`150.5` for 15050 cents, `0.25` for 25%); they now show `$150.50` and `25%`, as the legend and table do.
- The line, area and bar charts share their series setup, and BarList, BarSegment and DonutChart their slice setup
  No change in what they draw.

## 0.3.0

- **Money.** The format follows the stored shape: a plain number is `currency`, `{minorUnits, currency}` is `money`.
  `currency` now shows cents only when there are some ($1,235, $1,234.50). `format: "money"` works on Stat, DataTable
  columns, DataList items and every chart (`CHART_FORMAT`); validators report money or currency values in the wrong shape
  and mixed currencies in one chart. New `MoneyInput` edits a bound `{minorUnits, currency}` (or null), with `min`/`max`
  in minor units, locale separators (a group mark only where the locale puts one, a symbol only at either end), and numeric
  `@checks` bound to `/price/minorUnits`; a bound value that is not money is never read as an amount. Asked for by roux.
- **Phone, email and URL.** DataTable columns and DataList items take `phone`, `email` and `url` (`tel:`, `mailto:`, and
  http/https links in a new tab); DataList items take `format` and a bindable `value`. TextField takes `type: "tel" | "url"`
  beside email, with built-in checks (roux's rules and messages), canonical writes (E.164, trimmed) and a (614) 555-0142
  display after blur. Asked for by roux.
- **Value-schema annotations** (`com_jwcarman_valueSchema`) for every new binding: Stat, DataTable columns, every
  chart, TextField, MoneyInput, and a value bound inside a DataList item, typed by that item's own `format`
  (`/items/*/value`, selected on `/items/*/format`). The DataList one needs `@jwcarman/a2ui-surface-schema` 0.4.0,
  which the tests now use.
- **Built-in messages and Forms.** A built-in message shows once the field has been left once. Inside a Form, submit and
  Enter are held while an enabled input shows a built-in or parse error and focus moves to the first, selecting its Tab and
  opening its Accordion section first; a held submit also starts the app's own `validate` on it. Order: host error, parse error, host `validate`, built-in, `@checks`. Asked for by roux.
- **Provider settings:** `currencyDigits` (used before `Intl`, which disagrees with ISO 4217 for HUF, COP, IDR and
  others), `phone: {northAmerican, message}` and `messages: {email, url, amount}`.
- **For extension authors, exported:** `InputShell`'s `builtInError` and `parseError` props, `ValueCell`, `formatMoney`,
  `parseAmount`, `isMoney`, `digitsOf`, `toE164`, `phoneDisplay`, `isEmail`, `isWebUrl` and the types `Money` and
  `ValueFormat`.
- **Breaking renames before 0.3.0.** `FormProvider` is now `A2uiFormProvider` (and `FormProviderProps`
  `A2uiFormProviderProps`); `defineChakraCatalog`'s `exclude` is now `excludeFamilies`; `FAMILY_UI` is no longer
  exported; `useHostedField()` takes no argument (it reads the bound path itself).
- **Tabs and Accordion `items` are literal only**, built with the new `childItems`. A child id read from the data model
  is never resolved to a component, so a bound list could only show empty sections. `checkRules` accepts `childItems`
  where it asks for `listOf`.
- **List items follow the required-first rule** too: `checkRules` checks the props of a list's item objects, and a
  Menu item is now `label`, `action`, `icon`, `tone`.
- **Hooks for extension views**, exported: `useComponentNode`, `useBoundPath`, `useSendItemAction` and
  `useHostedField`. The README lists the helpers extensions may use (`toText`, `keyed`, `readList`, `paletteFor`,
  `axisLabel`).
- **A Form's submit Button must be inside it.** `validate` reports one that is not (a Dialog's own actions are outside
  its Form). A hidden submit Button no longer submits on Enter.
- **Dialog and Drawer triggers** carry Ark's trigger ARIA (`aria-haspopup`, `aria-expanded`, `aria-controls`) on the
  trigger Button itself, with no wrapper element; a click in the footer closes only when it lands on an enabled
  button.
- **Accessibility:** the required indicator shows on TagsInput, Checkbox and Switch; Slider's thumb is named by its
  label; RadioGroup, CheckboxGroup and chips take the field's ref, and the slider and group roles no longer carry
  `aria-required`.
- **Fixes:** Pagination drops a stale chosen page when its bound page changes; a line chart with `normalize` indexes
  each line to its first non-zero value (a line with none is not drawn); empty data lists pass the data and chart
  validators, which now take a field any row has (an optional field left out of the first row is no longer
  reported missing); Menu and Breadcrumb item actions resolve at their row and report a failed resolution on the surface's
  `onError`; an extension with the name of an included family throws; an implementation without a view throws a clear
  error; wrapped implementations are cached, so two catalogs share them.
- Component and prop descriptions reworded so no description names another component.

- **Off the deprecated `context` prop.** @a2ui/react 0.17 deprecates a view's `context` and will remove it. Every
  catalog implementation, the basic catalog's included, is now wrapped once to hand its node to the hooks its view
  calls, and nothing reads `context`: a Form's submit Button is matched by component id, bound paths come from the
  binding and the node's data scope, and Menu and Breadcrumb items resolve their actions at the node's row and send
  them through the surface. `ViewProps` no longer carries `context`, and `passOn` no longer passes it.

- **`visible` on every component.** `false` leaves a component, and everything inside it, off the screen, and a
  weighted Row or Column child leaves no space. Bound to a path or a function such as `not`, it follows the data; a
  bound path that holds nothing hides it. A hidden input keeps its value, and checks that read it still apply. It is
  part of `COMMON` (exported as `VISIBLE`, just before `weight`), the conventions paragraph explains it once, and
  `checkRules` reports a component without the shared `visible` or with it out of place. `createChakraCatalog` applies
  it around every implementation, extensions included, so no view reads it.

- **`excludeComponents` on `defineChakraCatalog`** leaves single components out by name, apart from `excludeFamilies`'
  families. An excluded component takes its guidance line and its surface checks with it, so an extension can supply
  its own component of that name (an app's own `DataTable`, say); a name defined twice otherwise still throws, and
  excluding a name no family defines throws. A family whose every component is excluded is left out. Asked for by roux.
- **Family guidance is an intro plus one line per component.** The instructions an agent reads now give each family
  an intro that names no component, then `- Name: ...` for each component, and no line names another component. The
  wording is otherwise the same.
- Breaking for code that reads `FAMILIES`: a `FamilyDef` now has `intro`, `guidance` (a line per component) and
  `validators` (keyed by the component each checks) in place of `validate`; `instructions` is still there, rendered
  from them.

- **`Form`** (inputs family): a real `<form>` whose `submit` names its default Button. Enter in a one-line field
  presses that Button, following HTML's implicit submission (not in a multiline TextField, a Select or a TagsInput);
  the press sends the Button's own action and respects its `@checks`. The catalog's validator reports a `submit` that
  names no component, or one that is not a Button. Asked for by roux.
- **Dialog and Drawer take a bindable `open`.** Bound to a path, the overlay opens and closes as the path changes and
  writes it when the user opens or closes it; while bound, its actions no longer close it, so the app closes it once
  the work succeeded. Unbound, nothing changes. Asked for by roux.
- **`A2uiFormProvider`: rules and errors from outside the surface.** A form library or contract gives each input rules and
  its current error, keyed by the absolute data-model path its `value` is bound to (a templated row's field resolves
  against its row; a literal value asks nothing). `rulesFor(path)` returns `{required?, maxLength?, validate?}`:
  `required` shows Chakra's indicator and sets `aria-required`, `maxLength` caps a TextField, and `validate` runs once
  the field has been left once. `errors` holds current errors by path, each shown until its field is edited, which
  calls `clearError(path)`. One message at a time: the outside error, then `validate`, then `@checks`. Without a
  provider nothing changes. Extension inputs built with `InputShell` and `useInputValue(props)` take part with
  nothing passed on. Asked for by roux.
- **`useCloseOverlay()`** closes the Dialog or Drawer a component is inside without sending an action; undefined
  outside one. Asked for by roux.
- **`useDisabled` is exported** beside `InputShell`, `useInputValue` and `ContainerShell`, so an app's own input
  behaves like the catalog's; the README shows how to build one.
- `renderMessages` from `/testing` takes `wrap`, to put something (an `A2uiFormProvider`) around the surfaces.

- **Value-schema annotations.** Components whose bound paths inference can't type now say what they hold, under
  `metadata.extensions.com_jwcarman_valueSchema` ([a2ui-surface-schema](https://jwcarman.github.io/a2ui-surface-schema/)): a
  DataTable's rows (a field per column key, numbers where the column has a format), each chart's rows (its `x`, `y`
  and series fields), a DateTimeInput's text by its `type`, a Stat's value (a number when formatted), and a
  Pagination's page (an integer from 1 that the user changes). A server can derive the JSON Schema of the data a
  surface needs and the values it sends back. The annotations are plain JSON: no new runtime dependency.
  `ComponentApi` takes optional `metadata`, `defineInput` takes it as a fifth argument, and `valueSchema()` and
  `NUMBER_CASES` help an extension annotate its own components.
- **Packaging.** Both packages declare Node 22 or later (`engines`), and each release's npm tarballs are attached to
  the GitHub Release with a signed SLSA provenance attestation (`gh attestation verify <tarball> -R jwcarman/a2ui-chakra`).

## 0.2.1

- **Button takes `@checks`.** While any check fails the button is disabled and shows that check's message under it,
  so a form's submit can wait for valid fields (asked for by a2ui-schema-form's Chakra binding). The rules check no
  longer treats every component with `@checks` as an input: only one built with `defineInput`, or one with a `value`.
- The test suite renders the 43 official A2UI v1.0 basic catalog examples through `createBasicCatalog()`: each renders
  with no console errors, its buttons send their events, its text fields write back, and the two forms whose submit
  carries `@checks` stay disabled until they are valid.

## 0.2.0

Breaking: 0.2.0 replaces the basic-catalog-plus-collections setup with one Chakra catalog. Apps change their setup
once; agents that speak the stock basic catalog keep working.

- **One Chakra catalog** in `@jwcarman/a2ui-chakra`. Its components follow one rulebook: the same prop names
  (`title`, `description`, `label`, `value`, `items`, `options`, `data`, `actions`), `tone` is
  `neutral | info | success | warning | error`, `size` and `gap` are `sm | md | lg`, `format` is
  `integer | decimal | currency | percent | compact` (`percent` reads a fraction), every list prop is a literal array
  or a `{"@path"}` binding, every input takes `label`, a bound `value`, `description`, `disabled`, `@checks`,
  `@accessibility` and an `action` sent after each change, and every component takes `weight` as its last prop (as in
  the basic catalog, so an agent calling a component positionally never fills it first). A rules test fails the build
  when a component breaks a rule.
  - **Prop order is part of the API.** An agent may call a component positionally (`@a2ui/agent`'s Express format maps
    arguments to props in schema order), so in every component the required props come first, the optional props
    follow, and `weight` is last. Button takes `label, action?, ...`, so `Button("Save", action)` works. A chart takes
    `data`, its required fields, then `title?` and `description?`: `BarList($/top, "name", "count", "Top items")`.
    An input takes `label, value`, its own required props (`options`, Slider's `max`), then `description?`,
    `disabled?`, `@checks?`, `@accessibility?`, `action?` and its own optional props. Card takes
    `child, title?, ...`; Dialog and Drawer take `trigger, title, child, ...` (their `title` is required: it is the
    overlay's accessible name); DataTable takes `data, columns, title?`; Fieldset takes
    `title, children, description?`. The JSON wire shape is unaffected.
  - Families: **layout** (Row, Column, Grid, Card, Tabs, Accordion, Divider), **text** (Heading, Text, Link,
    Blockquote, CodeBlock, Image, Avatar, Icon, QrCode, Video, Audio, DataList), **inputs** (TextField, NumberInput,
    Slider, DateTimeInput, Checkbox, Switch, PinInput, Rating, TagsInput, RadioGroup, Select, SegmentedControl,
    CheckboxGroup, Fieldset, Button, Menu), **overlays** (Dialog, Drawer), **navigation** (Breadcrumb, Pagination),
    **status** (Badge, Alert, Progress, Steps, Timeline, EmptyState), **data** (Stat, DataTable).
  - Setup: `defineChakraCatalog({id, exclude?, extensions?, instructions?})` from `@jwcarman/a2ui-chakra/catalog`
    (shared by the agent server and the browser), then `createChakraCatalog(def, uis)` in the browser.
- **The basic catalog is an adapter.** `createBasicCatalog()` renders the stock basic catalog id with its 18
  components, instructions and functions, each an adapter onto a Chakra catalog component, so the two look and behave
  the same. Visible changes for basic surfaces: ChoicePicker is a RadioGroup or CheckboxGroup (chips are the
  CheckboxGroup's chips); a horizontal List scrolls instead of wrapping; Modal is a Dialog; `TextField` with
  `variant: "number"` is a NumberInput and writes numbers, not text; the Image `avatar` variant is an Avatar. The other
  Image variants keep their basic sizes: `smallFeature`, `mediumFeature` and `largeFeature` are the Chakra Image's
  `sm`, `md` and `lg` squares, `icon` a 1.5rem square and `header` a full-width banner at most 16rem tall.
- **Removed from `@jwcarman/a2ui-chakra`:** `defineCatalog` (use `defineChakraCatalog`), `createChakraCatalog()`
  with no definition (use `createBasicCatalog()`; `createChakraCatalog` now requires a Chakra catalog definition),
  `BASIC_IMPLEMENTATIONS`, and the opt-in `layout` collection (`layout`, `GridApi`, `layoutUi`, `ChakraGrid`): Grid is
  in the layout family. `renderMessages` from `./testing` renders with `createBasicCatalog()` unless given a catalog.
- **Removed from the public API before it became a contract:** the 0.1 format names `int`, `pct` and `decimal1`
  (`NumberFormat` is now exactly the five catalog formats: use `integer`, `percent` and `decimal`); `Formatter.nice`,
  which nothing called; and the rule-checking internals `isSharedEnum`, `isSharedWeight`, `isListOf`, `unwrapSchema`,
  `isInputApi` and `isContainerApi`, which were exported from `./catalog` by accident (`checkRules` in `./testing`
  is the public check). `./catalog` exports the extension-author API the core README lists.
- **Retired packages:** `@jwcarman/a2ui-chakra-data`, `-status`, `-content`, `-forms` and `-navigation` get no 0.2.0;
  their components are in the Chakra catalog. Renamed or merged on the way: Insight is gone (use Alert), RatingGroup
  is Rating, Modal is Dialog, and the old tone words (`good`, `bad`, `danger` and the like) are the five tones above.
- `@jwcarman/a2ui-chakra-charts` is an extension of the Chakra catalog:
  `defineChakraCatalog({id, extensions: [charts]})` and `createChakraCatalog(def, [chartsUi])`. Charts name the fields
  they read (`x`, plus `y` or `series: [{key, label}]`) instead of requiring fixed field names; Chart is split into
  BarChart and DonutChart; every chart has the same Chart/Table toggle, and the bar/donut and line/area swaps are gone.
- Prompt size of the full catalog with charts, measured in a2ui-agent with `claude-sonnet-5-5` (input tokens of a
  one-word turn, less the same turn without a system prompt): the instructions are 5,169 characters, 1,650 tokens;
  with the component signatures and the A2UI Express contract that `@a2ui/agent` builds from the schemas, 60,173
  characters, 21,961 tokens. `exclude` leaves families out to shrink it.

## 0.1.1

- `@jwcarman/a2ui-chakra-charts`: BarList bars are a light tint (25% opacity) of the first chart color whatever the
  color is named. They used Chakra's `.subtle` shade only when the color ended in `.solid`, so an app's own color names
  (such as `series.spruce`) drew full-strength bars behind the labels.

## 0.1.0

First release.

- `@jwcarman/a2ui-chakra`: Chakra renderer for the complete A2UI v1.0 basic catalog (18 components) under the stock
  basic catalog id; `A2uiChakraProvider` (accent, locale, currency, chart colors, pluggable icons), `createA2uiSystem`,
  `defineCatalog` and `createChakraCatalog` for combining collections.
- `@jwcarman/a2ui-chakra-data`: Stat, Insight, DataTable.
- `@jwcarman/a2ui-chakra-charts`: Chart (bar, donut), LineChart, AreaChart, Sparkline, BarList, BarSegment, ScatterChart, RadarChart.
- `@jwcarman/a2ui-chakra-status`: Badge, Progress (bar and circle, indeterminate when unbound), Steps, Timeline, EmptyState.
- `@jwcarman/a2ui-chakra-content`: Avatar, Blockquote, CodeBlock (copy button), Link (http, https and mailto only), DataList (literal or bound items), QrCode.
- `@jwcarman/a2ui-chakra-forms`: Switch, Select (native dropdown), NumberInput (writes numbers), PinInput, SegmentedControl, RatingGroup, TagsInput, Fieldset; every input takes `checks` and `accessibility` like the basic inputs. Switch and SegmentedControl take an optional `action` sent after each change; SegmentedControl requires a `label` (`hideLabel` hides it visually).
- `@jwcarman/a2ui-chakra-navigation`: Accordion, Breadcrumb (last item is the current page), Pagination (writes the bound page, then sends its action), Menu (danger items in red), Drawer (start, end or bottom).
- Gallery site with every component, accent and light/dark controls, and a paste-your-own-messages panel.
- Seeded from `jwcarman/a2ui-agent` commit `a678bec`.
