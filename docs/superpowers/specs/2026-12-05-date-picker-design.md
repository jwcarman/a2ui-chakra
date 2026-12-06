# DateTimeInput's date: Chakra's DatePicker

Status: approved by James (2026-12-05): dates only, Chakra's standard DatePicker (approach 1).

## Why

`DateTimeInput` with `type: "date"` is the browser's native date box today: it looks different in each browser and
cannot be styled to match the catalog. Chakra 3.38 has a DatePicker; drawing the date with it gives one look
everywhere, as Select's combobox did in 0.6.0. It is also the first step toward a date range input.

## Approaches

- **Chakra's standard DatePicker (chosen).** A text box the user can type in, in the locale's format (`12/5/2026` in
  the US), and a button that opens a calendar. Chakra's own pattern, the least wiring of our own.
- **Segmented month/day/year boxes (DateInput) with the calendar.** Sturdier typing, but more wiring and further from
  what Chakra users expect. Can replace the typing later without changing props or value.
- **A calendar button only, no typing.** Slow for far dates and worse for keyboard users.

## Design

- Only `type: "date"` changes. `time` and `datetime` stay native, in both catalogs (`instant` affects only a date and
  time, so it does not touch this).
- Props and value do not change: the bound value is `YYYY-MM-DD`, read and written as today. An unreadable value shows
  blank, as today. `min` and `max` (`YYYY-MM-DD`) map to the DatePicker's own, so the calendar greys out dates outside
  them.
- The box shows and reads dates in the provider's `locale`, or the browser's without one (the provider's `locale` is
  today "for numbers"; its doc widens to dates).
- A pick from the calendar writes the date and closes the calendar. Typed text writes once it reads as a date; a clear
  button empties the field, writing `""`, as clearing the native box does.
- `disabled`, a disabled Fieldset, `@checks`, form rules and server errors by path, the label and description work as
  on every input (InputShell). In a Dialog or Drawer the calendar opens inside it (`OverlayContentContext`), as the
  choosers' lists do. Enter in the box submits a Form as from any one-line field, as the native date box does, once
  the typed text is written.
- `@internationalized/date` becomes a dependency of the core (DatePicker's date values).
- The CHANGELOG notes the new look; the components page, catalog snapshot and gallery sample update if their output
  changes.

## Non-goals

- Ranges, several dates, time or date and time in the DatePicker (later, with a range input).
- No new props.

## Left to the builder

- Calendar styling within Chakra's DatePicker; how typed text that is not a date is handled while typing (it writes
  nothing until it reads as a date); the clear button's exact place.
