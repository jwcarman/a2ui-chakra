# Money, phone, email and URL — design

For a2ui-chakra 0.3.0. Asked for by roux; decided with James on 2026-12-05.

## Why

roux stores money as `{minorUnits, currency}` (integer minor units, ISO 4217 code) and phones as E.164
(`+16145550142`). It adopts a2ui-chakra only once the catalog can show and edit both, so an agent has one way to do
each and roux carries no Money component of its own. Email and URL come along because they are the same kind of
thing: a typed value an input checks and a table shows as a link.

Success: an agent writing a roux surface shows a price, edits a price, takes a phone number and lists customers with
clickable phone and email columns using only catalog components, and the data model holds exactly what roux's server
sends and expects back.

## Goals

- `format: "money"` shows a `{minorUnits, currency}` value in its own currency.
- `MoneyInput` edits one, writing exact minor units.
- TextField `type: "tel"`, `"email"` and `"url"` check their text with a built-in rule and write the canonical form.
- DataTable columns show phone, email and URL values as `tel:`, `mailto:` and web links.
- Every new bound value is annotated for surface-schema (`com_jwcarman_valueSchema`).
- Fix `currency`'s rounding.

## Non-goals

- Currency conversion, or sums across currencies.
- Full international phone formatting (libphonenumber). Only North American numbers are shown pretty.
- A money format on NumberInput or Slider (MoneyInput is the money input).

## Anti-goals

- Any amount passing through floating point on the way in or out. A wrong digit count is a 100x error.
- Two shapes under one format name (a number *or* an object under `money`).
- A phone in the data model in any form but E.164 once the text is valid.
- A roux app validating phones two different ways.

## Approaches considered

**Money and `currency`.** (1) Keep both, each strictly typed (chosen). (2) Drop `currency`: charts would lose their
only money format and apps that store plain-number prices lose Stat, table and NumberInput support. (3) One `money`
format taking a number or an object: an agent that forgets the wrapper and writes `15050` silently shows $15,050.00;
with two strict formats it is a validator error. Rule stated to agents: **the format follows the stored shape**, a
plain number is `currency`, `{minorUnits, currency}` is `money`.

**Money input.** A dedicated `MoneyInput` (chosen) rather than a NumberInput format: its value is an object, its
currency travels with it, and the minor-unit conversion is real behaviour.

**Phone checking.** Built into TextField `type: "tel"` (chosen) rather than a `phone` check the agent must remember to
add to `@checks`; without it a surface accepts "call me".

**Where link formats live.** Split formats (chosen): `FORMAT` stays the five number formats (charts, NumberInput); a
wider `VALUE_FORMAT` adds `money`, `phone`, `email`, `url` for DataTable columns, and `STAT_FORMAT` adds only `money`
for Stat. One list for everything would let charts accept `phone`; links only would leave data-bound table cells
unclickable, roux's main case.

## Design

### Formats

- `FORMAT` (unchanged values): `integer`, `decimal`, `currency`, `percent`, `compact`. Used by NumberInput.
- `CHART_FORMAT` = `FORMAT.options` + `money`. Used by every chart's value `format` (and ScatterChart's `xFormat`).
- `STAT_FORMAT` = `FORMAT.options` + `money`. Used by Stat `format`.
- `VALUE_FORMAT` = `FORMAT.options` + `money`, `phone`, `email`, `url`. Used by DataTable column `format` and by a
  new optional `format` on each DataList item (`{"label", "value", "format"?}`), so a record page can show a total,
  an amount owed, a phone or an email (roux's Plumbing surfaces use money in DataList items most of all).
- Each is a shared enum (marked like `FORMAT`). `checkRules` accepts any of the three for a prop named `format`
  (`SHARED_ENUMS` learns a set of allowed shared enums per prop name).
- `CONVENTIONS` says: format is a number format (integer, decimal, currency, percent, compact) everywhere; Stat adds
  money; table columns add money, phone, email, url. currency is a plain number in the app's currency; money is
  `{"minorUnits", "currency"}`, an amount in its own currency.
- `chakra/data.tsx`'s own `FORMATS` set is replaced by the shared enums' options.
- Column alignment: number formats and `money` right-align; `phone`, `email`, `url` left-align.

### `currency` rounding fix

`currency` shows cents only when there are some: `$1,235`, `$1,234.50` (`trailingZeroDisplay: 'stripIfInteger'`,
with the currency's fraction digits as minimum and maximum). Changed in both `format.ts` and `formatOptions` in
`inputs/fields.tsx`. Chart ticks stay `$1,000`.

### Money

**Shape.** `{minorUnits: integer, currency: "USD"}`. `minorUnits` must satisfy `Number.isSafeInteger`; "no floats"
holds only within that range, and the spec says so.

**Digits.** A currency's fraction digits come from, in order: the provider's `currencyDigits` (a
`Record<string, number>`), then Intl. Intl disagrees with ISO 4217 for HUF, COP, IDR, PKR, LBP, IRR, MGA (0 vs 2) and
IQD (0 vs 3), so an app that uses those supplies them; roux supplies its own currency's digits from the server, as
its `digitsOf` does.

**Display** (`format: "money"`). `decimalTextOf(minorUnits, digits)` by string arithmetic, passed as a string to
`Intl.NumberFormat(locale, {style: 'currency', currency, min/maxFractionDigits: digits})`, as roux's `formatMoney`.
A value that is not a valid money object, or a currency code Intl rejects, shows as raw text (`toText`); nothing
throws while rendering. Mixed currencies in one column: each cell in its own currency, right-aligned.

**Stat.** `value` stays `DynamicString | DynamicNumber`; a money value reaches Stat only through a binding
(`{"@path": ...}`) to an object. (Builder's call, flagged: widening the literal type to an object is not needed by
roux and adds a third literal shape.)

**Validator.** A `validateMoney` surface check (like `validateData`): a Stat or DataTable column with `format: "money"`
whose bound value (or rows' field) is not `{minorUnits: safe integer, currency: 3 letters}` is reported, saying "money
reads {minorUnits, currency}; for a plain number use currency". One with `format: "currency"` whose value is an
object is reported, naming money. Empty and absent data are not reported (as `validateData`).

**`MoneyInput`** (inputs family, `defineInput`):
- `value`: bound path holding `{minorUnits, currency}` or null.
- `currency`: optional literal ISO code. Currency used: the bound value's, else this prop, else the provider's.
  When the bound value has one, it wins over the prop.
- `min`, `max`: optional integers in **minor units**.
- Message order differs from other inputs: while the text does not parse there is no value for a host `validate`
  to judge (it would see `null` and say "Must not be empty"), so MoneyInput's parse and digit messages come right
  after the host error and before host `validate`. Its `min`/`max` messages keep the usual built-in place. The
  description tells agents that an app's own rules (through `A2uiFormProvider`) replace `min` where it has them.
- Shows the currency's narrow symbol on the locale's side (`currencyPlacement`) and the amount with the locale's
  marks.
- Parsing: the locale's decimal mark and group separator (`numberMarks`, `typed`); a plain space or straight
  apostrophe stands for the locale's. Surrounding spaces and the currency symbol are ignored (`" 150 "`, `"$150"`);
  `"150."` and `".5"` parse. Up to the currency's digits after the mark. A leading `-` is a negative amount;
  negatives are allowed unless `min` says otherwise.
- Messages follow roux's `contracts/money.json`: "Must be an amount" (`abc`, `.`, `1e3`, `1.2.3`), "Must have at
  most 2 decimal places" (the currency's digits), "Must be a whole amount" (a 0-digit currency), "Must not be
  negative" (below a `min` of 0), "Must be at least {min}" / "Must be at most {max}" shown as amounts otherwise.
  The `parse` cases of money.json are test cases (the negative case with `min: 0`; the empty case is `required`'s).
- Writes `{minorUnits, currency}` whenever the text parses, keeping the typed text on screen (the `text`/`written`
  pattern NumberInput uses); reformats on blur. While the text does not parse it writes `null`, so no stale amount
  stays behind an error, and shows the parse message.
- Empty writes `null`. The input remembers the last currency, so clearing and retyping a EUR amount writes EUR.
- Numeric `@checks` (e.g. `numeric` on min) bind to `/price/minorUnits`; documented.
- valueSchema: `{anyOf: [{type: object, properties: {minorUnits: {type: integer}, currency: {type: string,
  pattern: "^[A-Z]{3}$"}}, required: [minorUnits, currency], additionalProperties: false}, {type: null}]}`.
- Works with `A2uiFormProvider` like every input (`InputShell`, `useInputValue`).

### Phone, email and URL inputs

TextField `type` becomes `text | email | password | multiline | tel | url`.

**Built-in rules.** A `tel`, `email` or `url` field checks its text with a built-in rule. Message order on an input
becomes: host error, host `validate`, **built-in rule**, `@checks`. An empty field passes the built-in rule (use
`required` for that). Like host `validate`, a built-in message shows once the field has been left once, then
follows each change; it never shows while the first value is still being typed. Since roux's rules and messages are
the built-in ones (tests run against roux's contracts), a roux user sees one message either way.

- **tel**: roux's rule. Strip `[ -().]`; refuse any `(0)`; North American `^(?:\+1|1)?([2-9]\d{2}[2-9]\d{6})$`
  becomes `+1` and the ten digits; international `^\+[2-9]\d{7,14}$`. Message "Must have its area code, or + and its
  country code". Tested against roux's `contracts/phone.json` (copied into the test fixtures with its source noted).
- **email**: roux's `contracts/email.json` pattern and message ("Must be a valid email address"), tested against
  its valid and invalid cases.
- **url**: `new URL(text)` with protocol `http:` or `https:`, message "Must be a web address starting with https://".

**Provider settings** (`A2uiChakraProvider`):
- `phone?: {northAmerican?: boolean; message?: string}`. `northAmerican` (default true) turns on the
  bare-ten-digit rule; false accepts only numbers written with `+` and a country code, `+1` included
  (`^\+[1-9]\d{7,14}$`). `message` replaces the phone message.
- `messages?: {email?: string; url?: string; amount?: string}` replaces the other built-in messages (amount:
  "Must be an amount"; the digit and range messages stay as they are).

**Writing.** While the text is valid, the field writes the canonical form: E.164 for tel, trimmed text for email and
url; the typed text stays on screen, so Enter-to-submit and an input `action` send the canonical value. While
invalid, it writes the raw text, so `required` and the error see what was typed. On blur, a valid tel field shows its
display form (below).

**roux.** roux's `rulesFor` supplies the same phone rule; it runs first and the built-in rule gives the same answer
and message, so the user sees one message. A roux surface does not need to name any check.

**Submitting past an error (decided).** Inside a `Form`, every input reports whether it shows a built-in error (a
tel, email or url rule, or MoneyInput's parse or range message) to its Form. While any does, the Form's submit
Button and Enter in the Form send nothing, and focus moves to the first input in error, whose message then shows
even if it was not yet left. Host errors and `@checks` keep working as today. Outside a Form nothing is blocked;
the conventions tell agents to put inputs and their submit Button in a Form. The Form registry is new: a context
provided by the Form view, which inputs built with `InputShell` join, extension inputs included.

**valueSchema.** tel: `{type: string, pattern: "^\\+[1-9]\\d{7,14}$"}`; email: `{type: string, format: email}`;
url: `{type: string, format: uri}`. Annotated because the built-in rules now enforce them: invalid raw text
is a draft the Form will not submit.

### Display formats in tables

- `phone`: a `tel:` link. A `+1` number with ten digits shows as `(614) 555-0142`; any other as stored.
- `email`: a `mailto:` link showing the address.
- `url`: a link opening in a new tab (`rel="noopener noreferrer"`), only for `http:`/`https:`; anything else shows as
  plain text.
- A value that is not a string shows as text, as today.

### Money on charts (decided)

A chart whose value `format` is `money` reads `{minorUnits, currency}` values in its value fields (y and every
series key; ScatterChart's x too when `xFormat` is `money`), so a server sends money in one shape everywhere.

- Plotting: each money value becomes `minorUnits / 10^digits` (digits as in Money, provider overrides first) in one
  shared reader in `packages/charts/src/common.tsx`, used by every chart before its data reaches the chart library.
  Stacking, normalising and scales work on those numbers unchanged.
- The chart's currency is its values' currency. Axis ticks show it like `currency` (cents only when there are some);
  tooltips and value labels show the exact amount with `formatMoney` of the original value where the row is at hand,
  else the plotted number with the currency's fixed digits.
- A value that is not a money object is left out of the plot, as a non-number is today.
- `normalize` on a LineChart indexes money like numbers (the result is no longer money; the format then shows
  indexed numbers, as `normalize` already does for `currency`).
- Charts' validator: under `money`, a value field holding a plain number, a malformed object, or more than one
  currency across the chart's values is reported ("…money reads {"minorUnits", "currency"}; for a plain number use
  currency" / "…mixes currencies USD and EUR; one chart shows one currency"); the number check accepts money objects
  under `money`.
- valueSchema: the charts' row annotations learn the money case for their value fields.

### Value-schema annotations

DataTable's row annotation (`NUMBER_CASES` today) learns the new cases: money → the money object (non-null),
phone/email/url → the string schemas above. Stat's value annotation learns money.

### Known gaps

- **DataList item values are not annotated.** The goal "every new bound value is annotated" is not met for a binding
  inside a DataList item (`items: [{"label": "Total", "value": {"@path": "/order/total"}, "format": "money"}]`). The
  a2ui-surface-schema extension (0.3.0) keys `binds` by top-level prop name, and it does not walk the items of a
  literal array prop, so neither `binds: {"items": ...}` nor a pointer such as `/items/*/value` reaches the binding:
  the path is left out of the derived schema altogether (verified; pinned by `value-schema.test.ts`). The fix belongs
  upstream in the extension (bindings nested in literal array items, selected on a sibling such as `/items/*/format`).
  Until then a server must type those paths itself. DataTable columns, Stat and the charts are annotated.

## Open for the builder

- File placement for the money and phone helpers (a `money.ts` and `phone.ts` beside `format.ts` is the obvious
  place); whether to export them (`formatMoney`, `toE164`) for extension authors (suggested: yes, documented).
- Exact Chakra parts for MoneyInput's symbol (an input addon or element).
- Tests pin `locale: 'en-US'` (and `de-DE`, `fr-FR` for separators) so they are deterministic.
- README and CHANGELOG entries.

## Test sources

- roux `contracts/phone.json`: every `e164` case maps to its value; every `invalid` case is refused with the message.
- roux `web/roux-web/src/money/money.ts`: `decimalTextOf`, `formatMoney` (USD `$150.00`, JPY `¥150`, EUR in de-DE
  `1.234,56 €`), `currencyPlacement`, `numberMarks` behaviours as cases.
