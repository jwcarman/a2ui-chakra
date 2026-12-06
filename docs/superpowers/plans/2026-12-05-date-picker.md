# DateTimeInput date as DatePicker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `DateTimeInput` with `type: "date"` (the default) draws Chakra's DatePicker instead of the native date box,
with unchanged props and a `YYYY-MM-DD` value.

**Architecture:** A new view, `DatePickerDate`, in `packages/core/src/chakra/inputs/date-picker.tsx`, draws the date;
`DateTimeInputView` hands a date to it and keeps the native `Input` for `time` and `datetime`. The value never passes
through a JS `Date`: `YYYY-MM-DD` ↔ `CalendarDate` via `@internationalized/date`'s `parseDate` and `toString()`.

**Tech Stack:** React 19, Chakra UI 3.38 `DatePicker` (Ark 5.40, zag 1.47), `@internationalized/date` 3.12, Vitest +
Testing Library (jsdom).

**Spec:** `docs/superpowers/specs/2026-12-05-date-picker-design.md`

## Global Constraints

- Only `type: "date"` changes; `time` and `datetime` stay the native `Input`, in the plain and the `instant` catalogs.
- Props and value unchanged: bound value `YYYY-MM-DD`; `min`/`max` are `YYYY-MM-DD`; an unreadable value shows blank.
- Shown and typed in the provider's `locale`, else the browser's.
- Calendar pick writes and closes; typed text writes once it reads as a date; the clear button writes `""`.
- Nothing is written on mount or when showing a value (only on an edit).
- The calendar portals into `OverlayContentContext` when present.
- Enter in the box submits a Form as from any one-line field.
- `@internationalized/date` becomes a dependency of `packages/core` (`^3.12.4`, the version Ark uses).
- No warning suppressions; no star imports; Sonar must stay at zero issues.

## Review Focus

1. A value with a time part (`2026-12-03T09:30:00Z`, `2026-12-03T23:30:00-05:00`) shows Dec 3 in every time zone: the
   date part is taken as text, never through `Date` (test in Task 1).
2. An `updateDataModel` that changes the bound date updates the box (test in Task 1).
3. Typing a partial or wrong date (`12/3`, `13/45/2026`) writes nothing and leaves the model unchanged (test in Task 1).
4. The basic catalog's DateTimeInput (`basic-adapter/inputs.tsx`, `enableDate`) uses the same view, so it changes too;
   its test in `packages/core/test/basic.test.tsx` must drive the picker (Task 1).
5. A disabled field (prop or Fieldset) cannot open the calendar or clear (test in Task 1).

---

### Task 1: DatePickerDate draws DateTimeInput's date

**Files:**

- Create: `packages/core/src/chakra/inputs/date-picker.tsx`
- Modify: `packages/core/src/chakra/inputs/fields.tsx` (`DateTimeInputView`), `packages/core/package.json`,
  `package-lock.json`, `packages/core/src/theme.ts` (the `locale` doc: "for numbers and dates")
- Test: `packages/core/test/chakra/inputs.test.tsx` (`describe('DateTimeInput')`, the round-trip table entry
  `name: 'DateTimeInput'`), `packages/core/test/basic.test.tsx`, `packages/core/test/chakra/form.test.tsx`,
  `packages/core/test/chakra/overlays-navigation.test.tsx`, `packages/core/test/chakra/datetime-instant.test.tsx` (its
  `type: 'date'` case)

**Interfaces:**

- Produces: `export function DatePickerDate(props: Readonly<{value: unknown; write: (v: string) => void; min?: string;
  max?: string; disabled: boolean; placeholder?: string; inputRef: Ref<HTMLInputElement>}>)` and
  `export const toCalendarDate = (v: unknown): CalendarDate | undefined` (reads the first 10 characters as
  `YYYY-MM-DD`, else undefined), both in `date-picker.tsx`.
- `DateTimeInputView` renders `<DatePickerDate …/>` inside `InputShell` when `type === 'date'`, passing `refAs(ref)` as
  `inputRef` so the label targets the DatePicker's input.

- [ ] **Step 1: Write the failing tests** in `describe('DateTimeInput')`, mounting with provider `locale: 'en-US'` unless
      stated (the third `mount` argument, as `datetime-instant.test.tsx` passes `timeZone`):
  - `shows a bound date in the locale's format`: `{v: '2026-12-03'}` → input value `12/3/2026`; with `locale: 'en-GB'`
    → `03/12/2026`.
  - `shows the date of a value with a time part`: `2026-12-03T09:30:00Z` and `2026-12-03T23:30:00-05:00` → `12/3/2026`.
  - `picks a day from the calendar`: click the trigger (`getByRole('button', {name: /calendar/i})` or the
    `[data-part="trigger"]`), click day 15 → model `/v` is `2026-12-15`, the content is closed.
  - `writes a typed date`: type `12/20/2026` and blur → `2026-12-20`.
  - `writes nothing for an incomplete or wrong date`: from `2026-12-03`, clear the box's text and type `13/45/2026`,
    blur → model still `2026-12-03` (or `""` only if the box was emptied: assert whichever the DatePicker does and
    record it as a ruling); typing `12/3` alone writes nothing.
  - `clears to an empty string`: click the clear trigger → `""`.
  - `greys out days outside min and max`: `min: '2026-12-05', max: '2026-12-20'`, open on `2026-12-10` → the cell
    for the 4th and the 21st has `data-disabled`, the 10th does not.
  - `leaves an unreadable value blank`: `{v: 'soon'}` → input value `''`.
  - `takes a new date from the data model`: `updateDataModel` `/v` → `2027-01-02` → input `1/2/2027`.
  - `writes nothing on mount`: the processor's model is unchanged and no write happens after render (spy as the
    existing "never rewrites" tests do, or assert the model still holds the raw `2026-12-03T09:30:00Z`).
  - `is disabled with the field`: `disabled: true` → the trigger and input are disabled; clicking does not open.
  - Replace the old type-attribute test: date mode has `[data-scope="date-picker"]`; `time` → `type="time"`,
    `datetime` → `type="datetime-local"`.
  - In `overlays-navigation.test.tsx`: `a date's calendar opens inside its Dialog` (the content's closest
    `[role="dialog"]` is the Dialog, as the chooser test checks).
  - In `form.test.tsx`: Enter in a date field after typing a full date submits the Form.

- [ ] **Step 2: Run them to see them fail**
      Run: `npx vitest run packages/core/test/chakra/inputs.test.tsx -t DateTimeInput`
      Expected: FAIL (no date-picker scope, input value is ISO).

- [ ] **Step 3: Add the dependency and implement `DatePickerDate`**
  - `npm install --workspace packages/core @internationalized/date@^3.12.4`.
  - `DatePicker.Root` controlled: `value={date ? [date] : []}`, `onValueChange={e => write(e.value[0]?.toString() ??
    '')}`, `min`/`max` via `toCalendarDate`, `locale` from `useA2uiTheme().locale` (omit when undefined),
    `disabled`. Control: `DatePicker.Input` (ref, placeholder) and `DatePicker.IndicatorGroup` with `ClearTrigger` and
    `Trigger`. Content in `<Portal container={useContext(OverlayContentContext)}>` with `DatePicker.Positioner` →
    `Content` → `View view="day"` (Header, DayTable), `view="month"`, `view="year"`, as Chakra's basic example.
  - `toCalendarDate`: regex `^\d{4}-\d{2}-\d{2}` on the text, then `parseDate`; catch its RangeError (e.g. `2026-02-30`)
    → undefined.
  - `DateTimeInputView`: for `type === 'date'` render `DatePickerDate` with `min`/`max` from `optionalText(props.min)`
    etc.; the native branch is unchanged for the other types.

- [ ] **Step 4: Run the tests**
      Run: `npx vitest run packages/core/test/chakra/inputs.test.tsx packages/core/test/basic.test.tsx packages/core/test/chakra/form.test.tsx packages/core/test/chakra/overlays-navigation.test.tsx packages/core/test/chakra/datetime-instant.test.tsx`
      Expected: PASS. Update the round-trip entry and `basic.test.tsx`'s date test to type `12/3/2026` (en-US) and blur,
      expecting `2026-12-03`.

- [ ] **Step 5: Full checks and commit**
      Run: `npm run lint && npm run typecheck && npm run format:check && npm test`
      Expected: all pass.
      Commit: `DateTimeInput's date is Chakra's DatePicker`.

### Task 2: Docs, snapshots, gallery

**Files:**

- Modify: `CHANGELOG.md` (new `## Unreleased`), `docs/guides/providers.md` (`locale` covers dates),
  `docs/components/inputs.md` and snapshots only if regenerated output changes.

- [ ] **Step 1: CHANGELOG** under a new `## Unreleased`: "**DateTimeInput's date is a calendar.** A date (the default
      type) is now Chakra's DatePicker rather than the browser's date box: typed in the provider's `locale`, picked
      from a calendar, cleared with a button. Its props and value do not change. Time and date-and-time are as before."
- [ ] **Step 2: Regenerate and check**
      Run: `npx vitest run scripts/docs-pages.test.ts -u`, then `npx vitest run -u packages/core/test/catalog-snapshot.test.ts`
      (alone), then `npm run build && npx vitest run gallery/test`
      Expected: PASS; `git diff --stat` shows only expected files.
- [ ] **Step 3: Look at it in a real browser** (gallery DateTimeInput sample, light and dark, in a Dialog): the calendar
      opens, picks, clears, and sits above the dialog.
- [ ] **Step 4: Commit** `DatePicker: docs and CHANGELOG`.
