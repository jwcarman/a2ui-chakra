# Money, phone, email and URL Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a2ui-chakra 0.3.0 shows and edits money (`{minorUnits, currency}`), phones (E.164), emails and web addresses, with built-in checks a Form enforces.

**Architecture:** Pure helpers (`money.ts`, `contact.ts`) carry all the arithmetic and rules, tested against roux's contract files. The formatter, the shared format enums, the data views, TextField and a new MoneyInput use them. A Form-level registry lets inputs with a built-in error block their Form's submit.

**Tech Stack:** TypeScript, React 19, Chakra UI v3 (Ark/zag), Zod, @a2ui/react 0.17, vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-05-money-phone-email-url-design.md` (read it with this plan).

## Global Constraints

- No warning suppressions of any kind; no star imports (CLAUDE.md).
- Test first for every task: watch each new test fail before writing code.
- No amount passes through floating point: minor units ↔ decimal text by string arithmetic; Intl receives a decimal *string*.
- `minorUnits` must satisfy `Number.isSafeInteger`.
- Nothing throws while rendering: an invalid money value or currency code shows as raw text (`toText`).
- Messages, exactly: phone "Must have its area code, or + and its country code"; email "Must be a valid email address"; url "Must be a web address starting with https://"; amount "Must be an amount"; "Must have at most {n} decimal places"; "Must be a whole amount"; "Must not be negative"; "Must be at least {min}" / "Must be at most {max}" ({min}/{max} formatted as money).
- Run tests from the repo root (`npx vitest run <path>`); vitest's config lives there.
- Full verification: `npm run build && npm run typecheck && npm run lint && npm run test:coverage`, every exit code 0.
- Regenerate catalog snapshots with `npx vitest run packages/core/test/catalog-snapshot.test.ts -u` (and the charts one) only when a task changes schemas or instructions; read the diff.
- Commit after each task; messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Ask James before pushing.

## Review Focus

1. **French grouping:** in `fr-FR`, a user types `1 234,50` with a plain space; it must parse as 123450 minor units (Intl writes a narrow no-break space). Test in Task 1.
2. **Server overwrites a draft:** while MoneyInput shows a half-typed `150.` the data model receives `{minorUnits: 9900, currency: "USD"}` from the server; the field must show `$99.00`. Test in Task 8.
3. **Bad currency codes:** `"usd"`, `"ZZ"` and `42` as `currency` must render raw text in Stat, a table cell and MoneyInput, never throw. Tests in Tasks 1, 4 and 8.
4. **Mixed currencies in a chart's rows** (one stray EUR row in a USD dashboard): the validator reports it, and the chart still renders the rest. Test in Task 9.
5. **Legacy phone in data:** a tel field whose bound value arrives as `"614-555-0142"` shows that text and leaves the model alone until the user edits it. Test in Task 7.
6. **Hidden or removed input:** an input in error that becomes `visible: false` (unmounted) stops blocking its Form. Test in Task 6.

## File Structure

- Create `packages/core/src/money.ts`: money shape, digits, decimal text, display, parsing, symbol placement.
- Create `packages/core/src/contact.ts`: phone, email and url rules and display.
- Create `packages/core/src/chakra/form-errors.ts`: the Form error registry context and hook.
- Create `packages/core/src/chakra/inputs/money.tsx`: MoneyInput view.
- Modify `packages/core/src/theme.ts`, `provider.tsx`, `format.ts`: settings, rounding fix, money in the formatter.
- Modify `packages/core/src/catalog/chakra/rules.ts`, `data.ts`, `inputs.ts`, `src/rules.ts`: enums, schemas, conventions, validators.
- Modify `packages/core/src/chakra/data.tsx`, `shells.tsx`, `inputs/fields.tsx`, `inputs/actions.tsx`, `inputs/index.ts`.
- Fixtures: `packages/core/test/fixtures/roux/{money,phone,email}.json`, copied verbatim from github.com/jwcarman/roux `contracts/`, each with a `README.md` line naming the source commit.

---

### Task 1: Money helpers

**Files:**
- Create: `packages/core/src/money.ts`
- Create: `packages/core/test/fixtures/roux/money.json`, `packages/core/test/fixtures/roux/README.md`
- Test: `packages/core/test/money.test.ts`

**Interfaces:**
- Produces:
  - `type Money = {minorUnits: number; currency: string}`
  - `isMoney(v: unknown): v is Money` — object, safe-integer `minorUnits`, `currency` matching `/^[A-Z]{3}$/` and accepted by Intl.
  - `digitsOf(currency: string, overrides?: Record<string, number>): number` — override first, else Intl's fraction digits.
  - `decimalTextOf(minorUnits: number, digits: number): string` — `15050, 2 → "150.50"`, `-5, 2 → "-0.05"`, `150, 0 → "150"`.
  - `formatMoney(v: unknown, opts: {locale?: string; digits?: Record<string, number>}): string` — `toText(v)` when `!isMoney(v)`.
  - `numberMarks(locale?: string): {decimal: string; group: string}` and `typed(text: string): string` (as roux's).
  - `currencyPlacement(currency: string, locale?: string): {symbol: string; side: 'before' | 'after'}`.
  - `type Parsed = {minorUnits: number} | {message: string} | {empty: true}`
  - `parseAmount(text: string, opts: {currency: string; digits: number; locale?: string}): Parsed`

- [ ] **Step 1: Copy roux's money.json into the fixtures** (`gh api repos/jwcarman/roux/contents/contracts/money.json --jq .content | base64 -d`), and note the source commit SHA in the README.
- [ ] **Step 2: Write the failing tests**
  - `it.each(money.parse)` for USD/JPY cases with locale `en-US`: a `minorUnits` case expects `{minorUnits}`; `"" ` expects `{empty: true}`; `"-5"` expects `{minorUnits: -500}` (negatives are the input's `min` to refuse, Task 8); every other `message` case expects that exact message, with `"Must have at most 2 decimal places"` built from `digits`.
  - `decimalTextOf` cases above; `formatMoney({minorUnits: 15000, currency: 'USD'}, {locale: 'en-US'}) === '$150.00'`; JPY 150 → `'¥150'`; EUR 123456 in `de-DE` → `'1.234,56 €'` (normalise NBSP to space in the assertion).
  - `digitsOf('HUF', {HUF: 2}) === 2`; `digitsOf('USD') === 2`.
  - `formatMoney` of `{minorUnits: 1, currency: 'usd'}`, `{minorUnits: 1, currency: 'ZZ'}`, `{minorUnits: 1.5, currency: 'USD'}` and `42` returns `toText` of the value and does not throw.
  - `parseAmount('1 234,50', {currency: 'EUR', digits: 2, locale: 'fr-FR'})` → `{minorUnits: 123450}`; `'1.234,50'` in `de-DE` → 123450; `'€ 12'` in `de-DE` → 1200.
  - `currencyPlacement('USD', 'en-US')` → `{symbol: '$', side: 'before'}`; `('EUR', 'de-DE')` → `{symbol: '€', side: 'after'}`.
- [ ] **Step 3: Run** `npx vitest run packages/core/test/money.test.ts`. Expected: FAIL (module not found).
- [ ] **Step 4: Implement `money.ts`.** Parse: `typed`, trim, strip the currency's narrow and standard symbols and the code, remove group marks, require `^-?\d*(\.\d*)?$` with at least one digit, then split on the decimal mark; too many fraction digits gives the digits message (`"Must be a whole amount"` when digits is 0); build minor units from the digit strings with `BigInt`-free string padding, checking `Number.isSafeInteger`. Display passes `decimalTextOf(...)` as a string to `Intl.NumberFormat` (cast as roux does), wrapped in try/catch returning `toText(v)`.
- [ ] **Step 5: Run** the test file. Expected: PASS.
- [ ] **Step 6: Commit** `Add money helpers, tested against roux's money contract`.

### Task 2: Phone, email and URL rules

**Files:**
- Create: `packages/core/src/contact.ts`
- Create: `packages/core/test/fixtures/roux/phone.json`, `email.json` (source noted in the README)
- Test: `packages/core/test/contact.test.ts`

**Interfaces:**
- Produces:
  - `PHONE_MESSAGE`, `EMAIL_MESSAGE`, `URL_MESSAGE` (exact strings in Global Constraints).
  - `toE164(text: string, opts?: {northAmerican?: boolean}): string | undefined` — undefined when invalid; `northAmerican` defaults true.
  - `phoneDisplay(e164: string): string` — `+1` + ten digits → `(614) 555-0142`; else unchanged.
  - `isEmail(text: string): boolean` — roux's email.json pattern.
  - `isWebUrl(text: string): boolean` — `new URL` succeeds with protocol `http:` or `https:`.

- [ ] **Step 1: Copy phone.json and email.json** into the fixtures.
- [ ] **Step 2: Write the failing tests:** every `phone.e164` key maps to its value; every `phone.invalid` is undefined; `phone.message === PHONE_MESSAGE`; with `{northAmerican: false}`, `"6145550142"` is undefined and `"+16145550142"` and `"+44 20 7946 0958"` are valid; `phoneDisplay('+16145550142') === '(614) 555-0142'`, `phoneDisplay('+442079460958') === '+442079460958'`; every `email.valid` passes and `email.invalid` fails, `email.message === EMAIL_MESSAGE`; `isWebUrl` true for `https://example.com/a?b`, `http://x.io`; false for `javascript:alert(1)`, `ftp://x.io`, `example.com`, `""`.
- [ ] **Step 3: Run** `npx vitest run packages/core/test/contact.test.ts`. Expected: FAIL.
- [ ] **Step 4: Implement** per the spec's rule (strip `[ -().]`, refuse `(0)` before stripping, NANP regex then international; with `northAmerican: false` only `^\+[1-9]\d{7,14}$` after stripping).
- [ ] **Step 5: Run.** Expected: PASS.
- [ ] **Step 6: Commit** `Add phone, email and web address rules from roux's contracts`.

### Task 3: Provider settings, currency rounding and money in the formatter

**Files:**
- Modify: `packages/core/src/theme.ts`, `src/provider.tsx`, `src/format.ts`, `src/chakra/inputs/fields.tsx` (`formatOptions`)
- Test: `packages/core/test/format.test.ts`, `test/provider.test.tsx`

**Interfaces:**
- Consumes: `formatMoney`, `digitsOf` (Task 1).
- Produces:
  - `A2uiTheme` gains `currencyDigits?: Record<string, number>`, `phone?: {northAmerican?: boolean; message?: string}`, `messages?: {email?: string; url?: string; amount?: string}`; `A2uiChakraProvider` takes and passes them.
  - `type ValueFormat = NumberFormat | 'money' | 'phone' | 'email' | 'url'`, exported from `format.ts`.
  - `Formatter.format(v: unknown, f?: ValueFormat): string` — `money` uses `formatMoney`; `phone` uses `phoneDisplay` for a string; `email`/`url` return the text (links are Task 4's).
  - `createFormatter({locale, currency, currencyDigits})`.

- [ ] **Step 1: Write the failing tests:** `currency` format of 1234.56 in en-US is `'$1,234.56'`, of 1234.5 `'$1,234.50'`, of 1235 `'$1,235'`; NumberInput with `format: 'currency'` showing 1234.5 displays `$1,234.50`; `format({minorUnits: 15050, currency: 'EUR'}, 'money')` in de-DE is `150,50 €`; with `currencyDigits: {HUF: 2}`, HUF 15050 shows `150.50` digits; `format('+16145550142', 'phone') === '(614) 555-0142'`; `useA2uiTheme()` inside a provider given `phone={{northAmerican: false}}` returns it.
- [ ] **Step 2: Run** them. Expected: FAIL.
- [ ] **Step 3: Implement.** Currency options in both places: `{style: 'currency', currency, trailingZeroDisplay: 'stripIfInteger'}` (Intl's own digits for the currency). Keep `useCreateFormatter` memoised on all three inputs.
- [ ] **Step 4: Run** the two files and the charts tests (`npx vitest run packages/charts`). Expected: PASS (update any chart test that pinned `$1,235`-style rounding of a fractional value).
- [ ] **Step 5: Commit** `Show cents in currency when there are some, and add money to the formatter`.

### Task 4: Format enums, schemas, conventions, and Stat, table and DataList display

**Files:**
- Modify: `packages/core/src/catalog/chakra/rules.ts`, `catalog/chakra/data.ts`, `catalog/chakra/text.ts` (DataList `FACT`), `catalog/chakra/index.ts`, `src/rules.ts`, `src/chakra/data.tsx`, `src/chakra/text.tsx` (DataList view)
- Test: `packages/core/test/chakra/data.test.tsx`, `test/chakra/text.test.tsx`, `test/chakra/rules.test.ts`, `test/value-schema.test.ts`, snapshots

**Interfaces:**
- Consumes: `ValueFormat`, `Formatter.format` (Task 3); `isWebUrl`, `phoneDisplay` (Task 2).
- Produces:
  - `STAT_FORMAT = shared('statFormat', z.enum([...FORMAT.options, 'money']))`, `CHART_FORMAT = shared('chartFormat', z.enum([...FORMAT.options, 'money']))` (charts switch to it in Task 9), `VALUE_FORMAT = shared('valueFormat', z.enum([...FORMAT.options, 'money', 'phone', 'email', 'url']))`, exported beside `FORMAT`.
  - `MONEY_SCHEMA` (non-null object, as the spec) and `CONTACT_CASES = {phone: {type: 'string', pattern: '^\\+[1-9]\\d{7,14}$'}, email: {type: 'string', format: 'email'}, url: {type: 'string', format: 'uri'}}`, exported for Tasks 7 and 8.
  - `checkRules`: `SHARED_ENUMS.format` (and `xFormat`) accepts any of `FORMAT`, `STAT_FORMAT`, `CHART_FORMAT`, `VALUE_FORMAT`.
  - A shared `ValueCell({value, format})` React component in `src/chakra/value.tsx` that renders formatted text, or the tel/mailto/web link, used by DataTable cells and DataList values (exported for extensions).

- [ ] **Step 1: Write the failing tests:**
  - Stat's `format` is `STAT_FORMAT`, DataTable column `format` is `VALUE_FORMAT`, charts and NumberInput still `FORMAT`; `checkRules` reports a `format` built from a fresh `z.enum` with the same values.
  - `CONVENTIONS` mentions money, phone, email and url, and says currency is a plain number and money is `{"minorUnits", "currency"}`; the `currency` description in every format enum's describe points to money.
  - DataList: an item `{label: 'Total', value: {'@path': ...}, format: 'money'}`, and a literal item with `format: 'phone'`, render the amount and the `tel:` link; the item object keeps the order label, value, format; an item without `format` renders as today.
  - Stat bound to `{minorUnits: 15000, currency: 'USD'}` with `format: 'money'` shows `$150.00`; bound to `{minorUnits: 1, currency: 'ZZ'}` shows raw text without throwing.
  - DataTable: a `phone` column renders `<a href="tel:+16145550142">(614) 555-0142</a>`; `email` renders `mailto:`; `url` renders `<a target="_blank" rel="noopener noreferrer">` for `https://…` and plain text for `javascript:alert(1)`; phone/email/url cells are left-aligned and a `money` cell right-aligned; a non-string phone value shows as text.
  - The value-schema test: a DataTable column with `format: 'money'` annotates its field with `MONEY_SCHEMA`; `phone`/`email`/`url` with `CONTACT_CASES`; Stat with `money` annotates `MONEY_SCHEMA`.
- [ ] **Step 2: Run** them. Expected: FAIL.
- [ ] **Step 3: Implement.** Replace `data.tsx`'s own `FORMATS` with `VALUE_FORMAT.options`; alignment right for number formats and `money`, left otherwise; links via Chakra `Link`. Extend the `NUMBER_CASES`-based `select` cases with money and contact cases. Write the conventions sentence and the `currency` description ("a plain number in the app's currency; for an amount with its own currency, use money").
- [ ] **Step 4: Run** the tests, then regenerate core and charts snapshots and read the diff. Expected: PASS; snapshot diff shows only the new formats, descriptions and conventions.
- [ ] **Step 5: Commit** `Add money, phone, email and url formats to Stat and table columns`.

### Task 5: Money validator

**Files:**
- Modify: `packages/core/src/catalog/chakra/data.ts` (beside `validateData`; register it under `validators` for Stat and DataTable)
- Test: `packages/core/test/chakra/data.test.tsx`

**Interfaces:**
- Consumes: `isMoney` (Task 1).
- Produces: `validateMoney: Validator`.

- [ ] **Step 1: Write the failing tests:** a Stat `format: 'money'` bound to `/price` holding `150.5` reports `Stat "s" reads /price, but money reads {"minorUnits", "currency"}; for a plain number use currency`; a DataTable `money` column whose rows hold `150.5` reports the same with the column key; a `currency` column whose rows hold money objects reports `…but currency reads a plain number; for {"minorUnits", "currency"} use money`; absent paths, empty lists, rows without the field and literal values are not reported (validateData covers those); the check reads rows only until the first offending row.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** `validateMoney(components, dataModel)`.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `Report money and currency values of the wrong shape`.

### Task 6: Built-in errors and the Form registry

**Files:**
- Create: `packages/core/src/chakra/form-errors.ts`
- Modify: `packages/core/src/chakra/shells.tsx`, `src/chakra/inputs/actions.tsx`, `src/index.ts` (no new public export beyond `InputShell`'s new prop)
- Test: `packages/core/test/chakra/form.test.tsx`, `test/chakra/shells.test.tsx`

**Interfaces:**
- Produces:
  - `FormErrorsContext` (undefined outside a Form) with `{report(id: string, entry: {message: string; focus: () => void; reveal: () => void} | undefined): void; first(): {focus; reveal} | undefined}`.
  - `InputShell` prop `builtInError?: string`: shown after the field has been left once (or once revealed), in the order host error, host validate, built-in, `@checks`; reported to the registry while defined (whether shown or not), withdrawn when undefined or on unmount.
  - `InputShell` prop `parseError?: string`: like `builtInError` (shown after leaving or reveal, reported to the registry), but ranked right after the host error and before host `validate`. For inputs whose text may not be a value yet (MoneyInput).
  - `touched` now also starts on blur for `builtInError` and `parseError` fields (not only when the host has `validate`).

- [ ] **Step 1: Write the failing tests** (use a probe extension input or the existing `extension-input` pattern, passing `builtInError`):
  - Outside a Form, an input with a built-in error shows it after blur, not before, and nothing is blocked.
  - Message order: host error beats host validate beats built-in beats `@checks`; host error beats `parseError` beats host validate.
  - In a Form, pressing the submit Button while an input has a built-in error sends no action, focuses that input and shows its message even though it was never left; Enter in a one-line field does the same.
  - Once the error clears, the Button sends.
  - An input in error that is hidden with `visible: false` (bound, then set to false) no longer blocks: the Button sends.
  - Two inputs in error: focus goes to the first in document order.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** The Form view provides the registry (a ref-held `Map` keyed by `useId`; order by `compareDocumentPosition` of the focused elements). The submit Button's `onClick` asks `first()`; if one exists it reveals and focuses it and sends nothing (the press is the Button's own, so Enter's implicit submission is covered by the same path). InputShell reports from an effect keyed on `builtInError`.
- [ ] **Step 4: Run** the Form, shells, form-provider and visible tests. Expected: PASS.
- [ ] **Step 5: Commit** `Hold a Form's submit while an input shows a built-in error`.

### Task 7: TextField tel, email and url

**Files:**
- Modify: `packages/core/src/catalog/chakra/inputs.ts` (TextField `type`, description, valueSchema), `src/chakra/inputs/fields.tsx` (`TextFieldView`)
- Test: `packages/core/test/chakra/inputs.test.tsx`, `test/value-schema.test.ts`

**Interfaces:**
- Consumes: `toE164`, `phoneDisplay`, `isEmail`, `isWebUrl`, messages (Task 2); theme `phone`, `messages` (Task 3); `InputShell builtInError` (Task 6); `CONTACT_CASES` (Task 4).

- [ ] **Step 1: Write the failing tests:**
  - `type: 'tel'`: typing `614-555-0142` writes `+16145550142` (on the keystroke that makes it valid) while the field still shows `614-555-0142`; after blur it shows `(614) 555-0142`; typing `call me` writes `call me` and after blur shows the phone message; Enter in a Form with `call me` sends nothing (Task 6 path).
  - Provider `phone={{northAmerican: false, message: 'Include the country code'}}`: `6145550142` shows `Include the country code` after blur.
  - A bound value of `614-555-0142` from the data model is shown as is and the model is unchanged until the user types.
  - `type: 'email'` writes the trimmed text and shows `Must be a valid email address` after blur for `ann@`; `type: 'url'` refuses `example.com` with the url message; provider `messages.email` replaces it.
  - The native input types are `tel`, `email`, `url`.
  - An empty field shows no built-in message.
  - valueSchema: TextField's value is annotated by `select: '/type'` with `CONTACT_CASES` for tel, email and url.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** TextField keeps local `text` (the NumberInput `text`/`seen`/`written` pattern) for tel; writes `toE164(text) ?? text` for tel, `text.trim()` when valid else `text` for email and url; passes `builtInError` computed from `text`; on blur a valid tel field sets its text to `phoneDisplay(e164)`.
- [ ] **Step 4: Run** the inputs, form and value-schema tests; regenerate the core snapshot. Expected: PASS.
- [ ] **Step 5: Commit** `Add tel and url to TextField, with built-in phone, email and url checks`.

### Task 8: MoneyInput

**Files:**
- Modify: `packages/core/src/catalog/chakra/inputs.ts` (`MoneyInputApi` in `INPUTS_APIS` and `INPUTS_GUIDANCE`), `src/chakra/inputs/index.ts` (`ChakraMoneyInput` in `INPUTS_UI`)
- Create: `packages/core/src/chakra/inputs/money.tsx`
- Test: `packages/core/test/chakra/money-input.test.tsx`, `test/value-schema.test.ts`, snapshots

**Interfaces:**
- Consumes: Task 1 helpers; Task 3 theme (`messages.amount`); Task 6 `builtInError` and `parseError`.
- Produces: `MoneyInputApi = defineInput('MoneyInput', <DynamicValue bound path>, {currency?: z.string().regex(/^[A-Z]{3}$/), min?: z.number().int(), max?: z.number().int()}, 'An amount of money typed in its currency.', valueSchema({value: <MONEY_SCHEMA or null>}))`; `ChakraMoneyInput`.

- [ ] **Step 1: Write the failing tests** (locale `en-US` unless stated):
  - Bound to `{minorUnits: 15000, currency: 'USD'}`, shows `150.00` with a `$` before it; typing `150.5` writes `{minorUnits: 15050, currency: 'USD'}`; blur shows `150.50`.
  - Currency source: bound value's currency wins over the `currency` prop; with no value, the prop; with neither, the provider's.
  - Clearing writes `null`; typing `12` into a field that had EUR writes EUR.
  - Unparseable `abc` writes `null` and, after blur, shows `Must be an amount`, even inside an `A2uiFormProvider` whose `rulesFor` gives `required: true` and a `validate` returning "Must not be empty" for null (the parse message comes before host `validate`; a host *error* still comes first); `150.555` shows `Must have at most 2 decimal places`; JPY `150.5` shows `Must be a whole amount`.
  - `min: 0` and `-5` shows `Must not be negative`; `min: 1000` and `5` shows `Must be at least $10.00`; `max: 100000` and `2000` shows `Must be at most $1,000.00`.
  - de-DE: `1.234,56` writes 123456 and the `€` sits after the amount.
  - Server overwrite: with `150.` typed, the model is set to `{minorUnits: 9900, currency: 'USD'}`; the field shows `99.00`.
  - Bound to `{minorUnits: 1, currency: 'ZZ'}`: renders without throwing, showing the raw minor units.
  - In a Form, Enter with `abc` sends nothing.
  - Provider `messages={{amount: 'Enter an amount'}}` replaces `Must be an amount`.
  - Works with `A2uiFormProvider` (`required` marks it; a host error shows and clears on edit).
  - valueSchema annotates `anyOf [MONEY_SCHEMA, {type: 'null'}]`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** the view with `InputShell`, `useInputValue`, Chakra `InputGroup` with the symbol as a start or end element per `currencyPlacement`, `inputMode="decimal"`, and the `text`/`seen`/`written` pattern keyed on `minorUnits` and `currency`.
- [ ] **Step 4: Run** the file, the conformance and catalog tests; regenerate snapshots. Expected: PASS.
- [ ] **Step 5: Commit** `Add MoneyInput`.

### Task 9: Money on charts

**Files:**
- Modify: `packages/charts/src/common.tsx`, each chart view that formats values (`bar-chart.tsx`, `line-chart.tsx`, `area-chart.tsx`, `bar-list.tsx`, `bar-segment.tsx`, `donut-chart.tsx`, `radar.tsx`, `scatter.tsx`, `sparkline.tsx`), `src/catalog/apis.ts` (`FORMAT_OF` → `CHART_FORMAT`, valueSchema money case), `src/catalog/validate.ts`
- Test: `packages/charts/test/money.test.tsx`, `test/validate.test.ts`, the charts snapshot

**Interfaces:**
- Consumes: `isMoney`, `digitsOf`, `formatMoney`, `Formatter` (Tasks 1, 3); `CHART_FORMAT`, `MONEY_SCHEMA` (Task 4).
- Produces in `common.tsx`:
  - `plotValue(v: unknown, format: unknown, digits?: Record<string, number>): number | undefined` — money under `money` → `minorUnits / 10 ** digitsOf(currency)`; a finite number otherwise; else undefined.
  - `chartCurrency(rows: Row[], keys: string[]): string | undefined` — the first money value's currency.
  - `useValueFormat(format: unknown, currency: string | undefined): (n: number) => string` — `money` formats the plotted number as that currency (ticks: cents only when there are some; tooltips: fixed digits); other formats as today.

- [ ] **Step 1: Write the failing tests:**
  - Each value chart (`it.each` over BarChart, LineChart, AreaChart, BarList, BarSegment, DonutChart, RadarChart, Sparkline, and ScatterChart with `xFormat: 'money'`) given rows whose value fields hold `{minorUnits, currency: 'USD'}` and `format: 'money'` renders without errors and shows `$150.50` in its value label or tooltip for 15050.
  - `plotValue({minorUnits: 15050, currency: 'USD'}, 'money') === 150.5`; JPY 150 → 150; `150.5` under `money` → undefined; a money object under `decimal` → undefined.
  - Validator: a plain number under `money` reports the shape message; USD and EUR in one chart reports `mixes currencies USD and EUR; one chart shows one currency`; money objects under `money` pass the number check.
  - The charts' valueSchema annotates value fields under `money` with `MONEY_SCHEMA`.
- [ ] **Step 2: Run** `npx vitest run packages/charts`. Expected: FAIL.
- [ ] **Step 3: Implement.** Route every chart's row values through `plotValue` where `seriesData`/`slices` build the plotted data; keep the original row for exact tooltips (`formatMoney`).
- [ ] **Step 4: Run** the charts tests; regenerate the charts snapshot and read the diff. Expected: PASS.
- [ ] **Step 5: Commit** `Plot money on every chart`.

### Task 10: Exports, docs and full verification

**Files:**
- Modify: `packages/core/src/index.ts`, `README.md`, `packages/core/README.md`, `CHANGELOG.md`
- Test: `packages/core/test/smoke.test.ts`, `test/readme.test.tsx`

**Interfaces:**
- Produces public exports: `ValueCell`, `CHART_FORMAT`, `formatMoney`, `parseAmount`, `isMoney`, `digitsOf`, `toE164`, `phoneDisplay`, `isEmail`, `isWebUrl`, `type Money`, `type ValueFormat`, `STAT_FORMAT`, `VALUE_FORMAT`.

- [ ] **Step 1: Write the failing smoke test** that each export above is defined.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Export them; document** in the README: the format rule (the format follows the stored shape), MoneyInput, tel/email/url, the provider settings (`currencyDigits`, `phone`, `messages`), Form submit blocking, and binding numeric checks to `/price/minorUnits`. CHANGELOG Unreleased entries for each, crediting roux.
- [ ] **Step 4: Run full verification** (Global Constraints). Expected: every exit code 0.
- [ ] **Step 5: Commit** `Document money, phone, email and url`.
