# Value Formats Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** DataTable columns and DataList items show dates, date-times, times, badges, lists and booleans, with
`labels`, `tones` and `emptyText`.

**Architecture:** Pure display helpers (`display.ts`, using 0.4.0's `zone.ts`) do the text; the shared `VALUE_FORMAT`
enum and the column/fact schemas gain the words and props; `ValueCell` renders them, reading the provider's
`timeZone` and `messages`; DataTable and DataList pass the new props.

**Tech Stack:** TypeScript, React 19, Chakra UI v3, zod 3, vitest, `Intl.DateTimeFormat`.

**Spec:** `docs/superpowers/specs/2026-12-05-value-formats-design.md`

## Global Constraints

- Repository `/Users/jcarman/IdeaProjects/a2ui-chakra`, branch `main`; commit on main, never push.
- Never suppress warnings (no eslint-disable, @ts-ignore, @ts-expect-error). No star imports. Prettier.
- Before each commit: `npm run build && npm run lint && npm run format:check && npm run typecheck && npm test`.
- Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- New words in `VALUE_FORMAT`, exactly: `date`, `dateTime`, `time`, `badge`, `list`, `boolean`.
- New props on DataTable columns and DataList items, exactly: `tones` (map value → shared tone), `labels` (map value →
  text), `emptyText` (string). All fixed, not bindable. No `hideWhenEmpty`.
- Empty = null, undefined, `""`, an empty array (or one whose items are all null/blank), or a non-finite number. The
  empty check comes before any format, label or tone lookup.
- Styles: `date` → `dateStyle: "medium"`; `dateTime` → `dateStyle: "medium", timeStyle: "short"`; `time` →
  `timeStyle: "short"`; provider `locale` and `timeZone`. en-US / America/New_York: `"2026-11-30"` → `Nov 30, 2026`;
  `"2026-11-30T14:30:00Z"` with dateTime → `Nov 30, 2026, 9:30 AM`; `"16:30"` → `4:30 PM`.
- A calendar day (`YYYY-MM-DD`) is never shifted by a zone. Instants are read with `zone.ts`, never `Date.parse`.
- A value its format cannot read is shown as it is.
- `Formatter`, `createFormatter`, `useCreateFormatter` signatures unchanged. `ValueCell` only gains optional props.
- Provider `messages` gains `yes` and `no` (defaults `"Yes"`, `"No"`).
- zod schemas may come from other zod 3 copies: inspect with `isZod`, never `instanceof`.

## Review Focus

1. A calendar day in a zone west of UTC (`"2026-11-30"`, provider `timeZone="Pacific/Honolulu"`) shows Nov 30, never
   Nov 29. — Task 1 test.
2. `format: "date"` on an instant just after midnight UTC shows the provider-zone day (`"2026-12-01T03:00:00Z"` in
   New York → Nov 30, 2026). — Task 1 test.
3. A badge on a boolean or number cell: `true` with `tones: {"true": "success"}` and `labels: {"true": "Active"}`
   shows a green "Active". — Task 3 test.
4. `emptyText` on a money column with a null cell shows the text, not `$0.00` or blank. — Task 3 test.
5. A bound DataList item whose value changes from a value to null at runtime disappears, and reappears when set again,
   without remounting the list. — Task 3 test.

---

### Task 1: Display helpers

**Files:**
- Create: `packages/core/src/display.ts`
- Modify: `packages/core/src/zone.ts` (export `instantMs`)
- Test: `packages/core/test/display.test.ts`

**Interfaces:**
- Consumes: `zone.ts` `instantMs(value: string): number | undefined` (now exported), `wallTime`.
- Produces (all pure, return `undefined` when the value is not readable, so the caller shows it as it is):
  - `isEmptyValue(v: unknown): boolean`
  - `showDate(v: unknown, locale: string | undefined, timeZone: string | undefined): string | undefined`
  - `showDateTime(v: unknown, locale: string | undefined, timeZone: string | undefined): string | undefined`
  - `showTime(v: unknown, locale: string | undefined): string | undefined`
  - `showList(v: unknown): string | undefined` (undefined for a non-array)
  - `showBoolean(v: unknown, words: {yes: string; no: string}): string | undefined`
  - `lookupKey(v: unknown): string | undefined` (string form of a string, number or boolean for `labels`/`tones`)

- [ ] **Step 1: Write the failing tests** in `display.test.ts` (`// @vitest-environment node`), with `en-US`:
  - `showDate('2026-11-30', 'en-US', 'Pacific/Honolulu') === 'Nov 30, 2026'` (Review Focus 1), and the same with
    `'Asia/Tokyo'` and `undefined`.
  - `showDate('2026-12-01T03:00:00Z', 'en-US', 'America/New_York') === 'Nov 30, 2026'` (Review Focus 2).
  - `showDate('2026-11-30T09:30', 'en-US', 'Asia/Tokyo') === 'Nov 30, 2026'` (zone-less: its own day).
  - `showDateTime('2026-11-30T14:30:00Z', 'en-US', 'America/New_York') === 'Nov 30, 2026, 9:30 AM'`;
    `showDateTime('2026-11-30T15:30+01', ...NY) === 'Nov 30, 2026, 9:30 AM'`;
    `showDateTime('2026-11-30T09:30', 'en-US', 'Asia/Tokyo') === 'Nov 30, 2026, 9:30 AM'`;
    `showDateTime('2026-11-30', ...)` is `undefined`.
  - `showTime('16:30', 'en-US') === '4:30 PM'`; `showTime('16:30:15', 'en-US') === '4:30 PM'`;
    `showTime('24:00', 'en-US')`, `showTime('7:30', 'en-US')` are `undefined`.
  - `showDate('2026-02-30', ...)`, `showDate('soon', ...)`, `showDate(5, ...)` are `undefined`.
  - `showList(['a', null, '', 'b', 3]) === 'a, b, 3'`; `showList('a')` is `undefined`.
  - `showBoolean(true, {yes: 'Sí', no: 'No'}) === 'Sí'`; `showBoolean('true', words)` is `undefined`.
  - `isEmptyValue` true for `null`, `undefined`, `''`, `[]`, `[null, '']`, `NaN`, `Infinity`; false for `0`, `false`,
    `' x'`, `['a']`, `{}`.
  - `lookupKey(true) === 'true'`, `lookupKey(3) === '3'`, `lookupKey({})` is `undefined`.
  - Output strings from `Intl` may contain U+202F before AM/PM in current ICU: normalise both sides with
    `.replace(/\s/g, ' ')` in the test, and say so in a comment.
- [ ] **Step 2: Run** `npx vitest run packages/core/test/display.test.ts` from the repo root — expect FAIL (module missing).
- [ ] **Step 3: Implement.** A calendar day is formatted with `timeZone: 'UTC'` at `Date.UTC(y, m-1, d)` so it never
  shifts; an instant is formatted in the given zone; a zone-less date-time is formatted as a UTC date with the same
  fields and `timeZone: 'UTC'`. Cache `Intl.DateTimeFormat` objects by `locale|zone|style`. `showTime` accepts
  `/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/`.
- [ ] **Step 4: Run** the test — PASS; then the full check list from Global Constraints.
- [ ] **Step 5: Commit** `Display helpers for dates, times, lists and booleans`.

### Task 2: Catalog: the new words and props

**Files:**
- Modify: `packages/core/src/catalog/chakra/rules.ts` (`VALUE_FORMAT`; a shared `VALUE_OPTIONS` object of `tones`,
  `labels`, `emptyText` schemas with their describe texts; conventions line: tones maps are lookups, not if/then rules)
- Modify: `packages/core/src/catalog/chakra/data.ts` (`COLUMN` gains `...VALUE_OPTIONS`; format describe text; value
  annotation cases; `DATA_GUIDANCE.DataTable`; `validateData` reports misplaced `tones`/`labels`)
- Modify: `packages/core/src/catalog/chakra/text.ts` (`FACT` gains `...VALUE_OPTIONS`; describe texts; `/items/*/value`
  cases; `isFact` and `validateText` accept an empty value with a non-empty label; misplaced `tones`/`labels` check)
- Modify: `packages/core/src/format.ts` (`ValueFormat` gains the six words)
- Modify: `packages/core/src/theme.ts` (`messages?: {email?, url?, amount?, yes?, no?}`, doc comment "Replacement texts")
- Regenerate: catalog snapshots and generated docs pages (`-u`, and the docs generation script used by earlier commits:
  see `git show 7fd2868 --stat`)
- Test: `packages/core/test/value-schema.test.ts`, `packages/core/test/chakra/data.test.tsx` or `rules.test.ts`,
  `packages/core/test/chakra/text.test.tsx`

**Interfaces:**
- Produces: `VALUE_FORMAT.options` includes the six words; `ValueFormat` type includes them; column and fact objects
  accept `tones?: Record<string, Tone>`, `labels?: Record<string, string>`, `emptyText?: string`.
- Produces: `A2uiTheme['messages']` has optional `yes`, `no`.

- [ ] **Step 0: Verify list binding on DataList.** Write a throwaway render test: a DataList item
  `{"label": "Tags", "value": {"@path": "/tags"}, "format": "list"}` with `/tags = ["a", "b"]`, and log what the view
  receives as `item.value` (temporarily allow `format` through). If it is the array, `list` is offered on DataList
  items. If web_core coerces or rejects it, leave `list` out of the DataList item describe text and its annotation case,
  and record that in the commit message. Delete the throwaway test.
- [ ] **Step 1: Write the failing tests:**
  - schema: a column `{key, label, format: "badge", tones: {"paid": "success"}, labels: {"paid": "Paid"}, emptyText: "—"}`
    parses; `tones: {"paid": "danger"}` fails with a message naming the allowed tones.
  - annotations (`surfaceSchema` as existing value-schema tests do): DataTable column `format: "date"` types the field
    as a nullable string accepting `"2026-11-30"` and `"2026-11-30T14:30:00Z"` (use `anyOf` if surface-schema's value
    cases accept it; otherwise `{type: "string"}` with a code comment saying why); `dateTime` accepts an instant and
    `"2026-11-30T09:30"`; `time` uses the `'time'` case; `boolean` → boolean; `list` → array of strings/numbers;
    `badge` → string|number|boolean. Same for DataList `/items/*/value`.
  - `validateData`: a column with `tones` and `format: "currency"` gives
    `DataTable "orders" column status has tones, which only apply with format "badge"`; `labels` with
    `format: "date"` gives `... has labels, which only apply with format "badge" or no format`. The same wording
    pattern for DataList items (`DataList "facts" item Status has tones, ...`), for literal items only.
  - `validateText` no longer reports a bound list whose item has `value: null` (label still required: an item with
    no label is still reported).
- [ ] **Step 2: Run** the focused tests — FAIL.
- [ ] **Step 3: Implement.** Describe texts name the new words briefly in the catalog's style; DataTable guidance
  becomes `{key, label, align?, format?, labels?, tones?, emptyText?}`.
- [ ] **Step 4: Run** the full check list; update snapshots and generated docs with `-u`; confirm the snapshot diff
  shows only the intended additions.
- [ ] **Step 5: Commit** `Catalog: date, time, badge, list and boolean formats, labels, tones and emptyText`.

### Task 3: Rendering

**Files:**
- Modify: `packages/core/src/chakra/value.tsx` (`ValueCell` props `{value, format?, labels?, tones?, emptyText?}`)
- Modify: `packages/core/src/chakra/data.tsx` (DataTable passes a column's `labels`, `tones`, `emptyText`)
- Modify: `packages/core/src/chakra/text.tsx` (DataList: `isFact` keeps an item with an empty value only when it has
  `emptyText`; passes the props)
- Test: `packages/core/test/chakra/data.test.tsx`, `packages/core/test/chakra/text.test.tsx` (or a new
  `value-formats.test.tsx`)

**Interfaces:**
- Consumes: Task 1 helpers; `paletteFor(tone)` from `chakra/tone.ts`; `useA2uiTheme()` `{locale, timeZone, messages}`.
- Produces: `ValueCell` exported signature gains the optional props above; existing callers unchanged.

- [ ] **Step 1: Write the failing tests** (render through the catalog as existing data/text tests do; provider
  `locale="en-US"`, `timeZone="America/New_York"`; normalise whitespace for Intl output):
  - DataTable: columns of `date`, `dateTime`, `time`, `list`, `boolean` show `Nov 30, 2026`,
    `Nov 30, 2026, 9:30 AM`, `4:30 PM`, `a, b`, `Yes`.
  - Provider `messages={{yes: 'Sí'}}`: a boolean cell shows `Sí`.
  - Badge: `"overdue"` with `tones: {"overdue": "error"}`, `labels: {"overdue": "Overdue"}` renders a badge with text
    `Overdue` styled like a Badge with `tone: "error"` (compare palette class/CSS as the conditional-render tests do);
    a value not in `tones` is neutral; `true` with `tones: {"true": "success"}`, `labels: {"true": "Active"}` shows a
    green "Active" (Review Focus 3).
  - `labels` with no format: `"ups"` with `labels: {"ups": "UPS Ground"}` shows `UPS Ground`; an unknown value shows
    as it is.
  - `emptyText: "—"` on a money column with a null cell shows `—` (Review Focus 4); on a list column with `[]` shows
    `—`; without `emptyText` a null cell is blank (today).
  - An unreadable value shows as it is: `format: "date"` on `"soon"` shows `soon`.
  - DataList: an item with `value: ""` and no `emptyText` is left out; with `emptyText: "None"` shows `None`; a bound
    list whose item value goes from `"x"` to `null` and back hides then shows the item, and the list root is the same
    DOM node throughout (Review Focus 5).
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement.** Order in `ValueCell`: empty → `emptyText` (muted, e.g. `color="fg.muted"`) or nothing;
  then `labels` (badge or no format); then the format. Badge reuses the Badge view's palette logic (`paletteFor`).
  Alignment: the new formats are not amounts, so `isAmountFormat` is unchanged.
- [ ] **Step 4: Run** the full check list.
- [ ] **Step 5: Commit** `Show dates, times, badges, lists and booleans in tables and fact lists`.

### Task 4: Docs, samples, changelog

**Files:**
- Modify: `docs/guides/formats.md` (sections for the six formats, `labels`, `tones`, `emptyText`; the `formatDate`
  note points at `format: "dateTime"` for zone-aware display in tables and fact lists)
- Modify: `docs/guides/providers.md` (`messages.yes`, `messages.no`)
- Modify: `packages/core/samples/chakra/DataTable.json` (date, dateTime, badge, list, boolean and an emptyText column),
  `packages/core/samples/chakra/DataList.json` (time, an emptyText item, a labels item)
- Modify: `CHANGELOG.md` (`## Unreleased`: the formats, the maps, `emptyText`, `messages.yes/no`; the DataList change:
  an item with an empty value, including `""`, is left out unless it has `emptyText`; `validateText` no longer reports
  items with empty values; asked for by roux)
- Regenerate: docs pages and sample snapshots (`-u`)

- [ ] **Step 1:** Make the changes. Every JSON example in the docs must parse against the catalog (the readme/docs
  tests check examples; run them).
- [ ] **Step 2: Run** the full check list.
- [ ] **Step 3: Commit** `Document value formats`.
