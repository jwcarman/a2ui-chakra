# Alert and Grid — design

## Why

Two gaps any app hits, not only analytics:

- An agent's most common message ("Your changes were saved", "This can't be undone") has no neutral component.
  Chakra's Alert is wrapped only as `Insight` in the `data` package, worded for analytics findings.
- Tiles and cards can't be laid out in even columns. `Row` wraps, but its items size to their content, so a set of
  Stats or Cards comes out ragged.

## Decision this design rests on

The A2UI basic catalog is a starter set, not a standard or a contract (decided 2026-12-04). The library may
restructure or replace basic components where a Chakra-shaped design is more useful. The protocol layer (data
binding, actions, `checks`, dynamic values, functions, message format) stays A2UI's. This reverses the "Changing
the basic catalog's contract" anti-goal in `docs/design.md` and the matching line in `docs/collections-design.md`;
both are reworded as part of this work. A review of the basic components themselves (Card, Modal, Button, Row and
Column) is separate, later work.

## Goals / non-goals

- Goals: a neutral Alert any app can use; an even-column Grid that fits its container, not the window.
- Non-goals: changing `Insight`; changing any basic component; a new npm package.
- Anti-goals: analytics wording in Alert; a Grid that stays four columns wide inside a narrow card or side panel.

## Approaches considered

- **Grid in `navigation`.** Fits "organising a bigger screen", but an app would need the navigation package for
  basic layout.
- **Grid in a new `layout` package.** Cleanest split, but a whole package (publishing, trusted publisher, docs) for
  one component.
- **Grid in core, as an opt-in `layout` collection (chosen).** Layout sits with Row and Column, no new package, and
  the basic components are untouched. Chosen once the basic catalog stopped being treated as a contract.

Alert had one sensible home: `status`, which is about saying where things stand.

## Alert (`status` collection)

- API `AlertApi`, name `Alert`:
  `{title: DynamicString, text?: DynamicString, tone?: 'info' | 'good' | 'warning' | 'bad'}` (`.strict()`).
  The tone names match Badge, Timeline and Insight, minus `neutral`. Default `info`.
- Describe text: a message about the screen or something the user just did (saved, failed, needs confirmation,
  can't be undone). One short title sentence, optional one or two sentences of text. Not for an item's state (use
  Badge). Neutral examples only.
- Rendering: Chakra `Alert.Root` with `variant="subtle"`, the indicator, title and optional description, and the same
  tone-to-status map as `Insight` (good→success, bad→error). `role="status"`.
- Collection instructions gain one line for Alert: one Alert per message, above the content it is about.
- `Insight` stays as is. Its description is reworded only to say it is for a finding about the data shown.
  `data` does not depend on `status`; the ~15 lines of rendering are duplicated on purpose.
- Samples: `samples/Alert.json` with at least two samples (a success after an action; a warning before an
  irreversible one). Render and catalog tests as for the other status components.

## Grid (core, opt-in `layout` collection)

- API `GridApi`, name `Grid`: `{children: ChildList, columns?: 2 | 3 | 4}` (`.strict()`). Default 2.
- Describe text: lays out like items (stat tiles, cards, short summaries) in even columns. `columns` is a maximum:
  the grid uses fewer when the space is narrow. Use Row for a few items of different widths, Column for a stack.
- Rendering: CSS grid sized by the container, not the viewport:
  `grid-template-columns: repeat(auto-fill, minmax(max(<min>, (100% - (columns - 1) * gap) / columns), 1fr))`,
  with the same gap as Row and Column (`3`). Children rendered with `buildChild`, as in the core layout file.
- Core exports:
  - `layout: Collection` (Grid plus instructions) from `@jwcarman/a2ui-chakra/catalog`, beside `defineCatalog`.
  - `layoutUi: CollectionUi` and `ChakraGrid` from `@jwcarman/a2ui-chakra`.
  - An app opts in with `collections: [layout, ...]` and `[layoutUi, ...]`, like any collection.
- If A2UI ever adds its own `Grid` to the basic catalog, `defineCatalog` throws a duplicate-name error at startup.
  That is acceptable: we'd rename or drop ours then.
- Samples: `samples/Grid.json` (core samples are gallery pages and tests): a grid of Stats-like Cards, and a grid with
  fewer children than columns. A render test checks the column template and that children render. A catalog test
  checks `layout` from the React-free entry.

## Wiring

- Gallery: add `layout` and `layoutUi` to its catalog definition; a Layout sidebar group with Grid; Alert in the
  Status group.
- README collection list, CHANGELOG `Unreleased` (Added: Alert, Grid; Changed: the basic-catalog principle).
- No new package, so `release.yml`, `pages.yml`, `check-packages` and Sonar settings are unchanged.
- Release as 0.2.0 (new components). Peer ranges move to `^0.2.0` only where a package needs the new core export.

## Calls I made (correct any)

- `columns` default 2, max 4; minimum column width `14rem` before the grid drops a column.
- `auto-fill` rather than `auto-fit`: two tiles in a 4-column grid keep tile width instead of stretching to half the
  row, so tiles look the same across grids.
- Alert's tones reuse `good`/`bad` (library vocabulary), not Chakra's `success`/`error`.
- Grid lives in core but is opt-in, so an app that only wants the basic components sees no change in its prompt.

## Left to the builder

Exact describe and instructions wording (within the rules above), extra samples, test details.
