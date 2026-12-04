# Next collections: status, content, forms, navigation — design

> **Superseded (2026-12-04).** These collections were folded into the one Chakra catalog in `@jwcarman/a2ui-chakra`
> (see [the Chakra catalog design](superpowers/specs/2026-12-04-chakra-catalog-design.md)); the
> `@jwcarman/a2ui-chakra-status`, `-content`, `-forms` and `-navigation` packages are retired. Kept as the 0.1 record.

Follows `docs/design.md`. Its anti-goals and constraints hold for every collection here: the protocol stays A2UI's
(the basic components themselves are a starting point, not a contract; revised 2026-12-04), model-facing text has no app-specific (analytics) wording, there is no hard-coded styling a
Chakra theme can't override, any subset of collections composes, and nothing is suppressed (no `eslint-disable`,
no `@ts-ignore`, no Sonar won't-fix).

## Why

James wants a reusable Chakra vocabulary for agent-built screens, built up over time in collections. The core is
the basic catalog; `data` and `charts` came out of the analytics demo. These four cover what agents commonly need
next: saying where things stand (**status**), presenting richer content (**content**), collecting richer input
(**forms**), and organising a bigger screen or offering several actions (**navigation**).

## The rule that shapes every collection

A collection is a vocabulary for the model, not a mirror of Chakra's docs. Every component costs prompt tokens and
gives the model one more choice to get wrong. So each collection is small, and each component is something an
agent would choose on purpose. Rendering details (Box, Tooltip, Popover, Portal), events (Toast) and components
that need the host app (FileUpload, ColorPicker) stay out. Where a component overlaps the basic catalog, its
description says when to use which.

## Packages (same layout as `packages/data`)

| Collection (`name`) | Package | Components |
|---|---|---|
| `status` | `@jwcarman/a2ui-chakra-status` | Badge, Progress, Steps, Timeline, EmptyState, Alert (added 0.2.0) |
| `content` | `@jwcarman/a2ui-chakra-content` | Avatar, Blockquote, CodeBlock, Link, DataList, QrCode |
| `forms` | `@jwcarman/a2ui-chakra-forms` | Switch, Select, NumberInput, PinInput, SegmentedControl, RatingGroup, TagsInput, Fieldset |
| `navigation` | `@jwcarman/a2ui-chakra-navigation` | Accordion, Breadcrumb, Pagination, Menu, Drawer |

Each package: `src/catalog/{apis,index}.ts` (zod only, React-free, the `./catalog` entry), optional
`src/catalog/validate.ts`, one `Chakra<Name>` implementation per component, `src/index.ts` exporting them and a
`<name>Ui: CollectionUi`, `samples/<Component>.json` (one file per component, at least two samples each; the
samples are tests and gallery pages), `test/render.test.tsx`, `test/catalog.test.ts` (React-free entry, neutral
wording, instructions present), `README.md`, `LICENSE` (copy of the root one), `tsup.config.ts`, the two tsconfigs.
Peer-depends on `@jwcarman/a2ui-chakra` `^0.1.0` like `data`. Version `0.1.0`.

Wiring per collection: root `workspaces` (after `charts`, before `gallery`), `npm install` for the lockfile,
`release.yml` publish list, `pages.yml` package build, the gallery's catalog definition and sidebar groups,
`scripts/check-packages.test.ts` package lists, `sonar-project.properties` sources and tests, the README's
collection list, and CHANGELOG `Unreleased`.

## How the protocol behaves (verified against @a2ui 0.17)

- Every `C.Dynamic*` prop arrives resolved, and when it is bound with `{"@path": ...}` the implementation also
  gets a `set<Prop>` writer (`value` → `setValue`). Inputs write back through it.
- A `checks` prop (`z.array(C.CheckRule).optional()`) makes the binder supply `isValid` and `validationErrors`.
  Every forms input takes `checks` and `accessibility` exactly as the basic inputs do, and renders like them:
  `Field.Root invalid={isValid === false}`, the label, `Field.ErrorText` for the errors, `accessibilityRef` on the
  focusable element.
- `C.Action` props resolve to functions, **including inside array items** (`items[i].action()` dispatches that
  item's event). Navigation relies on this.
- Child references (`C.ComponentId`, `C.ChildList`) are rendered with `buildChild`, as the core's Card, Tabs and
  Modal do (`one`/`many` helpers live in the core's layout file; copy the small pattern rather than deep-importing).

## Components

Model-facing `.describe()` text is the documentation the agent reads: say what it is for, when to choose it over a
neighbour, and limits (lengths, counts). Use neutral examples (orders, tasks, people, settings), not analytics.

### status — "where things stand". Display only; no bindings needed beyond dynamic text/number.

- **Badge** `{text, tone?: neutral|info|good|warning|bad}` — a short inline label (≤ 20 chars): a state like
  "Shipped", "Overdue". Chakra `Badge`, palette by tone.
- **Progress** `{label?, value?: DynamicNumber, max? (default 100), tone?, shape?: bar|circle, showValue?}` — how
  far along something is. Unset value = indeterminate. Chakra `Progress` / `ProgressCircle`; value text via the
  provider's formatter as a percentage of max.
- **Steps** `{steps: [{title, description?}], current: DynamicNumber}` — read-only position in a multi-step
  process; steps before `current` complete. Chakra `Steps` without triggers/next/prev. ≤ 7 steps.
- **Timeline** `{items: [{title, time?, text?, tone?}]}` (literal array, ≤ 12) — what happened, in order. Chakra
  `Timeline`.
- **EmptyState** `{title, text?, icon?: IconName}` — there is nothing to show yet, and why. Chakra `EmptyState`;
  icon from the provider's icon set (same name list as the basic Icon).

Instructions: prefer Badge over Text for a state; one Progress per task; Steps for where-am-I in a process,
Timeline for what-happened; EmptyState instead of an empty table/list.

### content — richer presentation.

- **Avatar** `{name, src?, size?: sm|md|lg}` — a person or organisation; initials when there is no image.
- **Blockquote** `{text, cite?}` — quoted words with attribution.
- **CodeBlock** `{code, language?, title?}` — preformatted code or config, monospace, scrollable, with a copy
  button. No syntax-highlighting dependency (language is shown as a label).
- **Link** `{text, url}` — opens an external page. Only `http:`, `https:` and `mailto:` URLs are rendered as
  links (anything else renders as plain text); `target="_blank"` with `rel="noopener noreferrer"` for http(s).
  Description says: for navigation inside the app use a Button with an action instead.
- **DataList** `{items: [{label, value}] | binding, orientation?: horizontal|vertical}` — key/value facts about one
  thing (an order's fields). Values are text; bound items accept an array of `{label, value}` from the data model.
  Malformed items are skipped. Optional validator: a bound path must hold an array of `{label, value}`.
- **QrCode** `{value, size?: sm|md|lg}` — a scannable code for a URL or short text. Chakra `QrCode`.

### forms — richer input than TextField / CheckBox / ChoicePicker / Slider.

Every input: `label` (DynamicString), `value` (bound, typed below), `checks?`, `accessibility?`, and behaves like
the basic inputs (write back on change; show validation). Descriptions say when to use it instead of a basic one.

- **Switch** `value: DynamicBoolean`, `action?` — an on/off setting (CheckBox is for agreeing or selecting in a
  form). Flipping it writes `value`, then fires `action` (the same write-then-send order as Pagination), so the
  agent hears about a setting that applies at once; without an action the value is only sent with a Button's action.
- **Select** `options: [{label, value}]`, `value: DynamicString`, `placeholder?` — one choice from a long list
  (> 6 options) as a dropdown; ChoicePicker for short lists. Use Chakra `NativeSelect` (accessible, testable).
- **NumberInput** `value: DynamicNumber`, `min?`, `max?`, `step?` — an exact number with steppers (Slider for a
  rough amount). Writes a number, never a string; an emptied field writes `null` (so a `required` check fails), a partial entry
  (`-`, `1.`) writes nothing.
- **PinInput** `value: DynamicString`, `length?` (default 6, 4–8), `mask?` — a short one-time code. The boxes are
  kept in local state and the joined string is written; the boxes are rebuilt only from a model value the component
  did not write itself, so an emptied middle box does not shift the later characters.
- **SegmentedControl** `options: [{label, value}]` (2–5), `value: DynamicString`, `hideLabel?`, `action?` — switch
  between a few views or modes. `label` is required like every input; `hideLabel` keeps it for assistive tech but
  hides it on screen (Chakra `VisuallyHidden`). Choosing writes `value`, then fires `action`, so the agent can answer
  a view switch with a new screen; without an action the choice is only sent with a Button's action.
- **RatingGroup** `value: DynamicNumber`, `count?` (default 5) — a star rating.
- **TagsInput** `value: DynamicStringList`, `placeholder?`, `max?` — a free-form list of short entries (labels,
  emails). An entry left in the input is added on blur, and pasted text is added, up to `max`.
- **Fieldset** `{legend, helperText?, children: ChildList, disabled?}` — groups related inputs under a heading.

Instructions: use the basic inputs first; these are for the cases named above. Bind every input's value to the data
model, and send it with a Button's action. Switch and SegmentedControl may also carry their own action, sent right
after each change, for a change the agent should hear about at once.

### navigation — organising a big screen, offering several actions.

- **Accordion** `{items: [{title, child: ComponentId}], multiple?, defaultOpen?: number[]}` — sections the user
  expands; ≤ 8. (Tabs when only one section is shown at a time.)
- **Breadcrumb** `{items: [{label, action?}]}` — where this screen sits; the last item is the current page (no
  action); earlier items with an action are buttons styled as links.
- **Pagination** `{count: DynamicNumber (total items), pageSize, page: DynamicNumber (bound, 1-based), action?}` —
  pages through a long list the agent serves page by page: changing page writes `page` then fires `action` (whose
  context can reference the page path).
- **Menu** `{label, items: [{label, action, tone?: danger}]}` (≤ 8) — several actions behind one button; use
  Buttons when there are only one or two.
- **Drawer** `{trigger: ComponentId, title, child: ComponentId, placement?: start|end|bottom}` — secondary detail
  that slides in, like the basic Modal but for longer content.

Instructions: prefer showing content over hiding it; Accordion and Drawer for secondary detail only.

## Quality bar (each collection)

- Every sample renders with no console errors; every API has an implementation and vice versa.
- Behaviour tests: inputs write back to the data model and show `validationErrors`; actions fire with their
  context (via `renderMessages(...).actions`); unset bindings don't crash; malformed agent data is skipped, never
  thrown on.
- `npm run build`, `npm run typecheck`, `npm run lint` and `npm test` pass; SonarCloud reports no new issues on the
  push to main.
- Gallery: the collection appears as its own sidebar group with every component.

## Left to the builder

Chakra sub-component choices, layout spacing, exact describe wording (within the rules above), extra samples.
