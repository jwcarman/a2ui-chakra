# Value formats: dates, times, badges, lists, booleans, empty values

Status: approved by James (2026-12-05), approach A, after a builder check. DataList empty-item rule (no hideWhenEmpty) approved.

## Why

roux renders its tables and fact lists with its own formatter (roux-web `src/surface/components/layout.tsx`
`formatValue`, `data.tsx`, `src/dates/format.ts`). Moving onto a2ui-chakra, it needs the same displays without the
server pre-formatting text. Counts are uses across one customer's 16 surfaces: date 15, dateTime 9, time 4, badge 11,
list 3, boolean 1. a2ui-chakra is a general library, so each is designed the way any app would want it.

0.4.0 also shipped a known limit: an instant shown through the basic `formatDate` appears in UTC, while the
DateTimeInput shows the provider's zone. The `dateTime` format here is the zone-aware display that closes that gap for
tables and fact lists.

## Scope

In: six new formats for DataTable columns and DataList items (`date`, `dateTime`, `time`, `badge`, `list`, `boolean`),
`tones` and `labels` maps, `emptyText` on columns and items. roux also asked for `hideWhenEmpty` on DataList items; it
is not needed, because an empty DataList item is already left out (see Empty values).

Out (moved to the paged DataTable round, where navigation is designed once): row links and a URL-template + provider
`navigate` callback, the DataList item `detail` popover. Also out: date formats on Stat or Text, a date-style option,
changing the basic catalog's `formatDate`.

## Principles (carried from 0.4.0)

- The catalog says what something means; the provider's locale, time zone and Chakra theming decide how it looks.
- Fixed choices are words the catalog can check. `tones` values are checked against the shared tone list.
- A value its format cannot read is shown as it is (today's rule for every format).

## Approaches considered

- **A. New words in the shared `format` enum, with their settings beside it on the column or item** (chosen). Matches
  money, phone, email and url: one shared enum (`VALUE_FORMAT`), one renderer (`ValueCell`), and value annotations
  that type each bound value by its format. Cost: columns and items gain optional props that apply to some formats
  only; the describe text says which.
- **B. A nested `display: {format, tones, ...}` object.** Rejected: breaks today's `format`, and models write flat props
  more reliably.
- **C. Cell templates** (a column names a component bound to the row field). Rejected: most flexible, but the agent
  writes a template per column and the value annotations cannot type cells simply.

## Design

`VALUE_FORMAT` gains `date`, `dateTime`, `time`, `badge`, `list`, `boolean`. DataTable columns and DataList items take
them (they already share `VALUE_FORMAT` and `ValueCell`); Stat and charts do not (`STAT_FORMAT`, `CHART_FORMAT`
unchanged).

### Dates and times

One fixed style per format, from the provider's `locale` and `timeZone` (browser defaults), through `Intl`. No style
option for the agent. Examples for en-US in America/New_York:

| `format` | Reads | Shown as |
| --- | --- | --- |
| `date` | `"2026-11-30"` (a calendar day, never shifted by any zone) | Nov 30, 2026 |
| `date` | an instant (`Z` or offset), e.g. `"2026-12-01T03:00:00Z"` | the day in the provider's zone: Nov 30, 2026 |
| `dateTime` | an instant | Nov 30, 2026, 9:30 AM (in the provider's zone) |
| `dateTime` | a zone-less `"2026-11-30T09:30"` | Nov 30, 2026, 9:30 AM (a wall time, shown as it is) |
| `time` | `"16:30"` or `"16:30:15"` | 4:30 PM |

- `date` uses `dateStyle: "medium"`; `dateTime` uses `dateStyle: "medium", timeStyle: "short"`; `time` uses
  `timeStyle: "short"`, all in the provider's locale.
- A calendar day is formatted as that day (no zone arithmetic), so it never moves a day either side.
- Instants are read with 0.4.0's `zone.ts` (its offset parser), not `Date.parse`.
- Anything else (a bad date, a number, free text) is shown as it is.
- `date` on a zone-less date and time (`"2026-11-30T09:30"`) shows its own calendar day. `dateTime` on a date alone
  (`"2026-11-30"`) is unreadable and shown as it is. `time` reads `HH:MM` or `HH:MM:SS` with hours 00-23; anything else
  is shown as it is.
- Value annotations: `time` → the existing time pattern. `date` and `dateTime` take more than one string form, so they
  are annotated with an `anyOf` of the forms (`date` | `date-time` | wall-time pattern) if surface-schema accepts
  `anyOf` in a value case; otherwise as `{type: "string"}`, with a code comment saying why. Either way the cell stays
  nullable, as every DataTable field is today.
- The formats guide's note on `formatDate` changes to point at `format: "dateTime"` for zone-aware display in tables and
  fact lists.

### Badge

```json
{"key": "status", "label": "Status", "format": "badge",
 "tones": {"paid": "success", "overdue": "error"}, "labels": {"paid": "Paid", "overdue": "Overdue"}}
```

- The cell shows a Badge (the catalog's own Badge look) with the value's label, coloured by `tones[value]`.
- `tones`: an optional map from a cell value to one of the shared tones; checked by the schema (a value outside the tone
  list fails with a message naming the allowed tones). A value not in the map, or no map, is neutral.
- This is a lookup, not 0.4.0's if/then rules: the cell's own value chooses, so no separate boolean field is needed.
  The conventions text says so in one line, so the two forms do not blur.
- An empty value gets the empty treatment (below), not a badge. An object or array is shown as it is.
- Value annotation: a string, number or boolean (nullable).

### Labels

- `labels`: an optional map from a cell value to the text shown. Applies with `badge` and with no format (a code shown
  as words, e.g. roux's delivery column). With any other format it is ignored, and the describe text says it goes with
  badge or no format.
- A value not in the map is shown as it is.
- Map keys are text; a number or boolean value is looked up by its string form (`true` → `"true"`).
- `tones` or `labels` given with a format they do not apply to is a likely agent mistake: `catalogDef.validate`
  reports it (e.g. `DataTable "orders" column status has tones, which only apply with format "badge"`).

### List

- `list` reads an array and shows its items joined with `", "`, each item shown as text (`toText`); null and blank
  items are skipped. An empty array (or one with only skipped items) is empty.
- Not an array: shown as it is.
- Annotation: an array of strings or numbers.
- A DataList item can only hold a list through a binding (its literal value is a string, number or boolean); the
  describe text says to bind it. **The builder verifies first** that web_core resolves an item's `{"@path"}` value to
  an array unchanged (the schema types it as a string, number or boolean binding). If it coerces or rejects arrays,
  `list` ships on DataTable only in this round and the describe text for DataList items leaves it out.

### Boolean

- `boolean` reads `true` or `false` and shows "Yes" or "No". Anything else is shown as it is.
- The words come from the provider's existing `messages`, which gains `yes` and `no` (defaults "Yes", "No"); its doc
  comment changes from validation messages to "replacement texts".
- Annotation: boolean.

### Empty values

- A value is empty when it is null, undefined, `""`, or an empty array.
- A value is also empty when it is a number that is not finite (`NaN`, `Infinity`), which `ValueCell` already hides.
- The empty check comes first, before any format, `labels` or `tones` lookup.
- `emptyText`: optional on every column and every DataList item; shown, muted, in place of an empty value. Applies to
  every format, including the number and money formats. A fixed prop, not bindable (presentation, per the 0.4.0
  principle).
- **DataTable:** an empty cell without `emptyText` is blank, as today.
- **DataList:** today an item whose value is null or missing is silently left out (`isFact`
  in `chakra/text.tsx`), and `validateText` reports such items in a bound list as an error. New rule: an item with an
  empty value is left out unless it has `emptyText`, in which case it shows with that text. So `""` and `[]` now hide
  the item too (today `""` shows a label with a blank value), and `hideWhenEmpty` is not added. `validateText` stops
  reporting items whose value is empty (an item still needs a non-empty `label`). This is a small visible change,
  noted in the CHANGELOG.

### Alignment

Today numeric and money columns default to right; everything else left. The new formats default to left.

### Validation and docs

- `catalogDef.validate` gains the misplaced `tones`/`labels` check above; `tones` values are schema-checked.
- `docs/guides/formats.md` gains sections for the six formats, `labels`, `tones` and `emptyText`.
- Gallery samples: a DataTable showing date, dateTime, badge, list, boolean and an emptyText column; a DataList with
  time, an emptyText item and a labels item.
- The DataTable and DataList describe texts and guidance lines name the new formats briefly; snapshots and generated
  docs pages update.

## Non-goals

- No links, popovers, navigation (next round).
- No per-cell conditional (if/then) tones in tables.
- No date-style or custom pattern props.
- No changes to Stat, charts, Text or the basic catalog's functions.

## Release

0.5.0, minor: new enum values and optional props only. Tell roux the mapping: its `moment` format is `dateTime`; its
`danger` badge tone is `error`; its delivery format becomes `labels` with no format (or `badge` + `labels`).

### Public API

- `Formatter`, `createFormatter` and `useCreateFormatter` stay as they are. Date, time, list and boolean display are pure
  helpers taking locale and time zone; `ValueCell` reads the provider's `timeZone` and `messages` through
  `useA2uiTheme()` and calls them.
- `ValueCell` (exported) gains optional props (`emptyText`, `labels`, `tones`); existing callers are unaffected.
- `ValueFormat` gains the six words.

## Left to the builder
- The muted style for `emptyText`.
- Exact describe-text wording within the catalog's style and length.
- Badge cell markup, reusing the Badge view's palette logic (`paletteFor`).
