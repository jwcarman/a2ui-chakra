# Formats

Components that show a value take a `format` instead of pre-formatted text: Stat, DataTable columns, DataList items,
NumberInput, and every chart and its table. The agent sends the value; the app decides how it reads.

## Numbers

| `format` | Value | Shown as (en-US, USD) | Notes |
| --- | --- | --- | --- |
| `integer` | `1234.5` | 1,235 | Rounded to a whole number. |
| `decimal` | `1234.567` | 1,234.57 | Up to two decimal places. |
| `currency` | `1234.5` | $1,234.50 | A plain number in the provider's `currency`. Cents show only when there are some: `1235` is $1,235. |
| `percent` | `0.256` | 25.6% | The value is a fraction: 0.25 is 25%. Up to one decimal place. |
| `compact` | `1234567` | 1.2M | Short form for large figures. |

Formatting goes through `Intl.NumberFormat`, in the `locale` and `currency` you give
[`A2uiChakraProvider`](providers.md#a2uichakraprovider). The defaults are the browser's locale and `USD`. A value that
is not a number is shown as it is.

```tsx
<A2uiChakraProvider locale="en-GB" currency="GBP">...</A2uiChakraProvider>
```

## Money

Money is stored as `{"minorUnits": 123450, "currency": "USD"}`: an integer count of the smallest unit, so no rounding
ever happens in the data model. The format follows the stored shape:

- a plain number is `currency`, and takes the provider's currency;
- a `{minorUnits, currency}` value is `money`, uses its own currency, and always shows that currency's own digits.

`format: "money"` is accepted by Stat, by DataTable columns, by DataList items and by every chart (the `CHART_FORMAT`
enum). A chart plots money in major units and labels it with its currency. `catalogDef.validate` reports a money or
currency value in the wrong shape in a Stat, a DataTable or a chart, and a chart that mixes currencies.

The provider's `currencyDigits` overrides Intl's minor-unit digits for a currency, for example `{HUF: 2}`.

### Entering money

[`MoneyInput`](../components/inputs.md#moneyinput) edits one money value. Its `value` is bound to `{minorUnits, currency}`
or null:

```json
{"component": "MoneyInput", "id": "price", "label": "Price", "value": {"@path": "/price"}, "currency": "USD", "min": 0}
```

- **Currency:** the value's own, else the last one the field held, else the `currency` prop, else the provider's.
- **`min` and `max`** are in minor units. Leave `min` out where the app's own rules (through `A2uiFormProvider`) already
  check the amount.
- **Typing** is read with the locale's marks: a thousands separator only where the locale itself puts one (en-US
  `1,234,567`, en-IN `12,34,567`; any other grouping is refused), a currency symbol only at the start or end. An empty field and text that is not an amount both write null; the latter also shows an
  error.
- **A bound value that is not money**, such as a lowercase currency or a bare number, is never read as an amount: the
  field shows the amount message until one is typed.
- **Numeric `@checks`** bind to the minor units: `{"@path": "/price/minorUnits"}`.

## Phone, email and URL

DataTable columns and DataList items take `phone`, `email` and `url` as a `format`:

- a phone shows as a `tel:` link;
- an email shows as a `mailto:` link;
- a URL shows as a link that opens in a new tab. Only `http` and `https` are linked; anything else is text.

[TextField](../components/inputs.md#textfield) takes `type: "tel" | "email" | "url"`, with built-in checks and canonical
writes:

- A phone is written as E.164 (`+16145550142`) and shown as `(614) 555-0142` after blur. Ten digits are North
  American; any other number needs `+` and a country code. The provider's `phone={{northAmerican: false}}` turns the
  ten-digit reading off.
- An email or URL is written trimmed. An email must look like an address; a URL must be http or https.

The provider's `phone.message` and `messages` (`{email?, url?, amount?, yes?, no?}`) replace the built-in texts. How these messages
behave inside a Form is on [Forms & Validation](forms.md#built-in-messages-and-forms).

## Dates and times

[DateTimeInput](../components/inputs.md#datetimeinput) writes ISO 8601 text: `"2026-12-03"` for a date and `"09:30"` for
a time. What it writes for a date and time is the catalog's choice, made once in `defineChakraCatalog`:

- `dateTime: "local"` (the default): a zone-less wall time, `"2026-12-03T09:30"`, whatever the provider's `timeZone`.
- `dateTime: "instant"`: a UTC instant, `"2026-11-30T14:30:00.000Z"`. The agent's instructions and the value's
  annotation (JSON Schema `date-time`) say so. The field shows and takes the wall time in the provider's `timeZone`
  (default the browser's), so one catalog serves users in any zone.

```ts
export const catalogDef = defineChakraCatalog({id: 'https://myapp.example/catalog/v1', dateTime: 'instant'});
```

```tsx
<A2uiChakraProvider timeZone="America/New_York">...</A2uiChakraProvider>
```

With `"instant"`:

- Any ISO 8601 instant is read, with `Z` or an offset (`"2026-11-30T15:30:00+01:00"`). A zone-less value already in the
  data is read as a wall time in the provider's zone, so data saved before the switch still shows right; it fails the
  `date-time` annotation until it is edited.
- A value is written only when the user edits it, never when it is shown. Edits are whole minutes.
- `min` and `max` are read the same way as the value.
- A wall time the zone skips (spring forward) moves forward by the gap: 02:30 on 8 March 2026 in New York is written as
  03:30 EDT. One that happens twice (fall back) is the earlier instant: 01:30 on 1 November 2026 in New York is the EDT
  one. The later repeated hour cannot be typed.
- `type: "date"` and `type: "time"` are unchanged: a date and a time of day have no instant.

!!! note "The `formatDate` function does not use the provider's zone"
    The basic catalog's `formatDate` function, which an agent may call in a Text, shows a time in the offset it was
    written with: `"2026-11-30T14:30:00.000Z"` formatted `HH:mm` is `14:30` (UTC), even where the provider's `timeZone`
    shows it in a DateTimeInput as 09:30, so the two can disagree on one screen. For a table or a fact list, use
    [`format: "dateTime"`](#dates-times-badges-lists-and-booleans), which does show an instant in the provider's zone.
    Otherwise, to keep them in step, have your server write the times a Text formats with the zone's offset:
    `"2026-11-30T09:30:00-05:00"` formats as `09:30`.

## Dates, times, badges, lists and booleans

DataTable columns and DataList items take six more formats, for values that are not numbers:

| `format` | Value | Shown as (en-US) | Notes |
| --- | --- | --- | --- |
| `date` | `"2026-12-03"` | Dec 3, 2026 | A calendar day, an instant, or a zone-less date and time (its own day). |
| `dateTime` | `"2026-11-30T14:30:00.000Z"` | Nov 30, 2026, 9:30 AM | An instant, shown in the provider's `timeZone`, or a zone-less wall time, shown as it is. |
| `time` | `"09:30"` | 9:30 AM | `HH:MM` or `HH:MM:SS`, hours 00 to 23. |
| `badge` | `"overdue"` | a coloured label | The value as a label; see [Labels and tones](#labels-and-tones). |
| `list` | `["red", "green"]` | red, green | The items joined with commas; empty and null items are skipped. |
| `boolean` | `true` | Yes | `true` and `false` as the provider's `yes` and `no` words. |

Dates and times follow the provider's `locale`, in the medium date and short time styles of `Intl.DateTimeFormat`. An
instant is shown in the provider's `timeZone` (default the browser's); a day and a zone-less wall time are shown as
they are written, whatever the zone. A value the format cannot read (`"soon"`, `"2026-02-30"`) is shown as it is, so
nothing disappears. `list` is for a bound array: in a DataList, `"value": {"@path": "/tags"}` reaches the item as the
array. `boolean` reads only `true` and `false`; any other value is shown as it is.

The words come from the provider's `messages`, which default to "Yes" and "No":

```tsx
const messages = {yes: 'Oui', no: 'Non'};

<A2uiChakraProvider messages={messages}>...</A2uiChakraProvider>;
```

```json
{"component": "DataTable", "id": "root", "data": {"@path": "/invoices"}, "columns": [
  {"key": "issued", "label": "Issued", "format": "date"},
  {"key": "paidAt", "label": "Paid", "format": "dateTime", "emptyText": "-"},
  {"key": "status", "label": "Status", "format": "badge", "labels": {"paid": "Paid", "overdue": "Overdue"},
   "tones": {"paid": "success", "overdue": "error"}},
  {"key": "tags", "label": "Tags", "format": "list"},
  {"key": "sent", "label": "Sent", "format": "boolean"}
]}
```

### Labels and tones

- **`labels`** swaps a value for the text to show: `{"paid": "Paid"}`. It applies with `format: "badge"`, and with no
  `format` at all (the label is shown as plain text). A value not listed is shown as it is. A number or a boolean is
  looked up by its text: `"3"`, `"true"`.
- **`tones`** colours a badge by its value: `{"paid": "success", "overdue": "error"}`, each one of `neutral`, `info`,
  `success`, `warning` or `error`. A value not listed is `neutral`. It applies with `format: "badge"` only.
- Both are fixed text, not data-bound, and keyed by the value itself (not if/then rules, as a component's `tone` takes).
  The keys are matched by the value's own keys only, so a key such as `constructor` is never looked up from the
  prototype.
- `catalogDef.validate` reports `tones` on a column or fact whose format is not `badge`, and `labels` on one whose
  format is neither `badge` nor left out, because they would be ignored.

### Empty values

`emptyText` is shown, muted, in place of an empty value, with any format: `null`, `""`, an empty list (or one of only
empty items), and a number that is not finite. Without `emptyText` an empty table cell is blank, and **an empty fact
is left out of a DataList** altogether, including a value of `""`. `validateText` no longer reports DataList items whose
values are empty.

```json
{"component": "DataList", "id": "root", "items": [
  {"label": "Shipped", "value": {"@path": "/shippedAt"}, "format": "dateTime", "emptyText": "Not yet"},
  {"label": "Status", "value": {"@path": "/status"}, "format": "badge", "tones": {"open": "info"}}
]}
```

## Dates on chart axes

Chart axes and tooltips shorten time keys: `2025-03` reads Mar 25, `2025-Q2` reads Q2 25, and `2025-03-07` reads
Mar 7. Anything else is shown as it is.

## For extension authors

- `useFormatter()` returns the provider's formatter. `ValueCell` renders a value in any `format`.
- `axisLabel` labels time the way the charts do.
- From `@jwcarman/a2ui-chakra`: `formatMoney`, `parseAmount`, `isMoney`, `digitsOf`, `toE164`, `phoneDisplay`, `isEmail`,
  `isWebUrl`, and the types `Money` and `ValueFormat`.
- From `@jwcarman/a2ui-chakra/catalog` (React-free): the format enums `FORMAT`, `STAT_FORMAT`, `CHART_FORMAT` and
  `VALUE_FORMAT`, and `MONEY_SCHEMA`. Use them as they are, so an agent learns each once.

!!! note "Formats in a derived data-model schema"
    Stat, DataTable columns, DataList items, the charts' rows, TextField and MoneyInput say what their bound paths hold
    (`com_jwcarman_valueSchema`). A server deriving a surface's data-model schema with
    [`@jwcarman/a2ui-surface-schema`](https://jwcarman.github.io/a2ui-surface-schema/) 0.4.0 or later therefore gets
    money as `MONEY_SCHEMA`, and phone, email and URL as strings. Each DataList item's bound value is typed by that
    item's own `format`.
