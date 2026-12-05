# Searchable Select and MultiSelect Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Select becomes a searchable Chakra Combobox (same props and value), and a new MultiSelect picks several of many
choices into a string array.

**Architecture:** One new file, `packages/core/src/chakra/inputs/combobox.tsx`, holds both views. They share the
option list and the search, and each is a controlled Chakra `Combobox` inside `InputShell`. MultiSelect draws its chips
above the box. The catalog gains `MultiSelectApi` in the inputs family, and the provider's `messages` gains four texts.

**Tech Stack:** React 19, Chakra UI v3 (`Combobox`, `Tag`, `createListCollection`), zod 3, vitest with jsdom and
Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-05-multiselect-design.md`. A throwaway prototype that James approved is at
`/private/tmp/claude-501/s/799054377509/scratchpad/Prototype.tsx`. Read it for the Combobox wiring, but don't copy it
as is: it filters the collection itself, and it leaves unpicked text in the box after Escape (see Task 2).

## Global Constraints

- **Value and order:** Select's value is a string, and clearing writes `""`. MultiSelect's value is an array of strings
  in the order they were picked. A missing or null value means nothing is chosen.
- **Options:** each is `{label, value, description?, inactive?}`, given as a literal list or a binding. An inactive
  option is never offered. A chosen inactive option still shows, marked with `messages.inactive`.
- **Message defaults:** `noMatches` "No matches", `remove` "Remove", `inactive` "(inactive)", `maxChoices`
  "Up to {max}". `{max}` is replaced with the number.
- **Chip remove buttons** are named `` `${messages.remove} ${chip text}` ``, e.g. "Remove Ann Lee".
- **Search** filters by label, ignoring case. Text that is typed and not picked is dropped when the list closes or the
  box loses focus.
- **Enter** inside a Form never submits from either component.
- **Repo rules:** no warning suppression of any kind, and no star imports. Every commit ends with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- **Tests:** vitest runs from the repo root, e.g. `npx vitest run packages/core/test/chakra/inputs.test.tsx`.

**Ruling: `inactive` goes on a Combobox-only option schema.** The spec says "the shared option schema gains
`inactive`". RadioGroup, SegmentedControl and CheckboxGroup would ignore it, though, and an agent that set it there would
get a silent no-op. So `inactive` is only in the options schema of Select and MultiSelect. Cost if wrong: one more line
in OPTION, plus behaviour in three views.

## Review Focus

1. **A bound value whose option list arrives later, or changes.** The box or chips must show the label once the option
   arrives, not stay stuck on the raw value. Task 2 has a test for this.
2. **Changing the value from outside** (the agent updates the data model) while the box is idle: Select's box text must
   follow. Task 2 has a test.
3. **A chosen value that is in no option:** it shows the value itself. A MultiSelect chip for it can be removed, and
   picking another option keeps it. Task 3 has a test.
4. **`max` lower than the number already chosen** (the data came in over max): nothing more can be added, every ticked
   option can still be removed, and nothing is cut silently. Task 3 has a test.
5. **Duplicates or non-strings in a bound MultiSelect value** (`["a","a",3,null]`): reading drops non-strings
   (`toStringList`) and keeps the first of each duplicate. A pick or remove writes the cleaned list. Task 3 has a test.

---

### Task 1: Messages, the inactive option, and shared helpers

**Files:**
- Modify: `packages/core/src/theme.ts`: the `messages` type and its doc comment.
- Modify: `packages/core/src/catalog/chakra/inputs.ts`: add `CHOICE_OPTION` (OPTION plus `inactive`) and a
  `choiceOptions(what)` that mirrors `options(what)`.
- Modify: `packages/core/src/chakra/inputs/shared.ts`: `Option` gains `inactive?: boolean`, and `optionsFrom` reads it
  (true only when it is `true`).
- Test: `packages/core/test/chakra/helpers.test.tsx`.

**Interfaces:**
- Produces:
  - `messages?: {…existing; noMatches?: string; remove?: string; inactive?: string; maxChoices?: string}` on
    `A2uiTheme`.
  - `Option.inactive?: boolean`.
  - `CHOICE_OPTION` and `choiceOptions(what: string)` in `inputs.ts`. Its describe text is: `` `${what} Each is
    {"label", "value", "description"?, "inactive"?}, or a binding like {"@path": "/people"} to such an array. An
    inactive option is not offered, but still shows when it is already chosen.` ``
  - The `inactive` field's describe text is `'true for a choice that can no longer be picked, e.g. a deactivated
    person; it still shows where it is already chosen.'`

- [ ] **Step 1: Write the failing test.** In helpers.test.tsx, write
  `optionsFrom keeps inactive only when it is true`.
  `optionsFrom([{label:'A',value:'a',inactive:true},{label:'B',value:'b',inactive:'yes'}])` returns
  `[{label:'A',value:'a',description:undefined,inactive:true},{label:'B',value:'b',description:undefined,inactive:undefined}]`.
  Use `toEqual`, and adjust the expected shape if the existing tests compare `description: undefined` differently.
- [ ] **Step 2: Run it, and check it fails.** `npx vitest run packages/core/test/chakra/helpers.test.tsx`
- [ ] **Step 3: Implement.** Add the `messages` fields and the inactive helpers above. Don't change `OPTION` and
  `options` yet: Select moves to `choiceOptions` in Task 2.
- [ ] **Step 4: Run the test again**, and run `npm run typecheck`. Both should pass.
- [ ] **Step 5: Commit** with the message "Options can be inactive; messages for the searchable choosers".

### Task 2: Select becomes a searchable Combobox

**Files:**
- Create: `packages/core/src/chakra/inputs/combobox.tsx`. Move `SelectView` and `ChakraSelect` here from
  `choices.tsx`, remove them from choices.tsx, and drop the `NativeSelect` import if nothing else uses it.
- Modify: `packages/core/src/chakra/inputs/index.ts`: import `ChakraSelect` from `./combobox`.
- Modify: `packages/core/src/catalog/chakra/inputs.ts`:
  - `SelectApi` options become `choiceOptions('The choices, in order.')`.
  - The value describe text becomes `` `${BOUND}the chosen option's value is written there. Use it for one choice from
    a long list (more than 6); the user can search it by typing.` ``
  - The component description becomes `'One choice from a long list, in a box the user can search.'`
- Modify: `packages/core/src/chakra/inputs/actions.tsx:56`. The comment still holds ("a Select … does not submit"), so
  leave it.
- Test: `packages/core/test/chakra/inputs.test.tsx` and `packages/core/test/chakra/form.test.tsx`.

**Interfaces:**
- Consumes:
  - `Option` and `optionsFrom` from shared.ts;
  - `messages.noMatches` and `messages.inactive` from `useA2uiTheme()`;
  - `InputShell`, `useInputValue` and `useDisabled` from `../shells`.
- Produces, in combobox.tsx, for Task 3:
  - `matching(options: Option[], text: string): Option[]`: the options that aren't inactive and whose label contains
    the trimmed text, ignoring case.
  - `shownLabel(options: Option[], value: string, inactiveMark: string): string`: the option's label, plus
    `` ` ${inactiveMark}` `` when it is inactive, or `value` itself when no option has it.
  - `OptionItems({items, noMatches})`: `Combobox.Empty`, then one `Combobox.Item` per option, with its label, its
    description under it in muted `textStyle="sm"` (as in RadioGroup), and `Combobox.ItemIndicator`.

**How the box text works.** This is the part the prototype got wrong. Keep `typing: string | null` in state.
- The Combobox's controlled `inputValue` is `typing ?? (Select ? shownLabel(current) : '')`.
- `onInputValueChange` sets `typing` to the new text when `reason === 'input-change'`, and to `null` for every other
  reason.
- `onOpenChange` sets `typing` to `null` when the list closes, which drops unpicked text.
- The collection is `createListCollection({items: matching(options, typing ?? ''), itemToString: o => o.label,
  itemToValue: o => o.value})`.
- Root props: `value={current ? [current] : []}`, `openOnClick`, `disabled={off}`, `width="full"`, and
  `onValueChange={e => write(e.value[0] ?? '')}`.
- The control holds `Combobox.Input` (which gets the shell's ref and the placeholder) and `Combobox.IndicatorGroup`
  with `ClearTrigger` and `Trigger`. The content goes in a `Portal`.
- If an Enter test fails, add an `onKeyDown` on the input that calls `preventDefault()` for Enter. Ark runs its own
  handler first, so this doesn't stop Enter from picking an option.

- [ ] **Step 1: Write the failing tests** (in inputs.test.tsx unless noted):
  - **Round-trip table, the `Select` row.** `drive` becomes: click the `combobox` named 'L', then click
    `getByRole('option', {name: 'Large'})`. The expected value is still `'lg'`.
  - **The placeholder test.** Rename it to `Select shows its placeholder in the empty box`. Assert
    `screen.getByRole('combobox', {name: 'Size'}).getAttribute('placeholder')` is `'Pick one'`.
  - **`Select shows the chosen option's label`.** With `{v: 'lg'}`, the combobox's value is `'Large'`.
  - **`Select follows a value written from outside`.** Mount with `{v: 'sm'}`, write `/v` = `'lg'` through the
    processor (as other tests do), and wait for the box value to be `'Large'`. This is Review Focus 2.
  - **`Select shows the label once bound options arrive`.** Mount with `{v: 'lg', sizes: []}` and options bound to
    `/sizes`, then write `/sizes` = OPTIONS. The box value becomes `'Large'`. This is Review Focus 1.
  - **`Select filters by label as the user types`.** Type 'LAR' and get exactly one `option`, named 'Large'.
  - **`Select says No matches`.** Type 'zzz' and `getByText('No matches')` is present. Then pass
    `messages: {noMatches: 'Nothing'}` through the provider the way the existing `noData` test does, and expect
    'Nothing'.
  - **`Select drops typed text that is not picked`.** Type 'xy' and press `{Escape}`. The box shows the chosen label, or
    `''` when nothing is chosen. The value is unchanged.
  - **`Select clears to an empty string`.** With `{v: 'lg'}`, click the clear trigger
    (`[data-part="clear-trigger"]`), and `/v` is `''`.
  - **`Select hides an inactive option but shows it when chosen`.** Use options
    `[{label:'Ann',value:'ann',inactive:true},{label:'Ben',value:'ben'}]` with `{v:'ann'}`. The box value is
    `'Ann (inactive)'`, and when the list is open there's no option named 'Ann'.
  - **`Select shows an unknown value as itself`.** With `{v: 'zz'}`, the box value is `'zz'`.
  - **form.test.tsx:** keep `does not submit on Enter in a Select`. Add
    `does not submit on Enter in an open Select`: open the list, press `{ArrowDown}{Enter}`, check that `/size` is
    `'sm'`, and check that `actions` is `[]`.
  - **accessibility.test.tsx:** add `['Select', {options}, 'combobox']` to the `@accessibility` table.
- [ ] **Step 2: Run the tests, and check they fail** for the right reason: there's no combobox, or the role is
  missing.
- [ ] **Step 3: Implement** combobox.tsx as described in Interfaces and "How the box text works". If Ark needs it in
  jsdom, stub `Element.prototype.scrollIntoView` in the tests, next to `./resize-observer`. Stub only in tests, never
  in src.
- [ ] **Step 4: Run** `npx vitest run packages/core/test/chakra`. Everything should pass, including the existing
  'label above, description below' and options-from-a-binding tests.
- [ ] **Step 5: Commit** with the message "Select becomes a searchable combobox".

### Task 3: MultiSelect

**Files:**
- Modify: `packages/core/src/catalog/chakra/inputs.ts`:
  - Add `MultiSelectApi` right after `CheckboxGroupApi`, in `INPUTS_APIS` and in `INPUTS_GUIDANCE`.
  - Change CheckboxGroup's guidance only if it would contradict the new line. Its current text, "for several of a few
    choices.", is fine.
- Modify: `packages/core/src/chakra/inputs/combobox.tsx`: add `MultiSelectView` and `ChakraMultiSelect`.
- Modify: `packages/core/src/chakra/inputs/index.ts`: put `ChakraMultiSelect` in `INPUTS_UI` after
  `ChakraCheckboxGroup`, matching the order of the APIs.
- Modify: `packages/core/test/chakra/inputs.test.tsx`: add `'MultiSelect'` after `'CheckboxGroup'` in the family names
  list.
- Modify: `packages/core/src/chakra/index.ts` and `src/index.ts`, but only where Select's view or implementation is
  exported today. Mirror that for MultiSelect.
- Test: `packages/core/test/chakra/inputs.test.tsx`, `form.test.tsx` and `accessibility.test.tsx`.

**Interfaces:**
- Consumes: `matching`, `shownLabel` and `OptionItems` from Task 2, and `messages.remove` and `messages.maxChoices`.
- `MultiSelectApi`:
  ```ts
  defineInput('MultiSelect',
    C.DynamicStringList.describe(`${BOUND}the chosen options' values are written there as an array of strings, in the order chosen.`),
    {
      options: choiceOptions('The choices, in order.'),
      placeholder: C.DynamicString.optional().describe('Shown in the search box, e.g. "Add a person".'),
      max: z.number().int().min(1).optional().describe('The most choices allowed.'),
    },
    'Several choices from a long list: the chosen ones show as chips above a box the user can search.')
  ```
  The `INPUTS_GUIDANCE` line is `MultiSelect: 'for several of many choices.'`

**The view:**
- **Reading the value:** `chosen = unique(toStringList(value))`, keeping the first of each.
- **When the list is full:** `full = max !== undefined && chosen.length >= max`. The collection's `isItemDisabled` is
  `o => full && !chosen.includes(o.value)`.
- **Root props:**
  - `multiple` and `closeOnSelect={false}`;
  - `value={chosen}` and `onValueChange={e => write(e.value)}`;
  - the same `typing` handling as Select, except that the idle box text is `''`.
- **Chips:** a `Wrap` above the `Combobox.Root`, inside the shell. Each chip is a `Tag.Root` whose `Tag.Label` is
  `shownLabel(...)`, and whose `Tag.CloseTrigger` is named `` `${remove} ${text}` ``. It writes `chosen` without that
  value, and it's disabled when `off` is.
- **Backspace:** in the input's `onKeyDown`, Backspace with empty `typing` and a non-empty `chosen` writes
  `chosen.slice(0, -1)`.
- **Full message:** when `full`, `Combobox.Content` starts with a muted `textStyle="xs"` line showing the `maxChoices`
  text with `{max}` replaced.

- [ ] **Step 1: Write the failing tests:**
  - **Round-trip table, a MultiSelect row.** Use `props: {options: OPTIONS}` with model `['sm']`. `drive` clicks the
    combobox named 'L', then the option 'Large'. The expected value is `['sm', 'lg']`.
  - **`MultiSelect adds in pick order and keeps the list open`.** From `[]`, pick Large and then Small without
    reopening the list. The value is `['lg', 'sm']`, and the box text is `''` after each pick.
  - **`MultiSelect removes a ticked option when it is picked again`.** From `['lg']`, pick Large, and the value is
    `[]`.
  - **`MultiSelect shows chips with remove buttons`.** From `['sm', 'lg']`, the chips read Small and Large. Clicking
    `button {name: 'Remove Small'}` leaves `['lg']`. With `messages: {remove: 'Drop'}`, the button is named
    'Drop Large'.
  - **`Backspace in an empty MultiSelect box removes the last chip`.** From `['sm', 'lg']`, focus the box and press
    `{Backspace}`. The value is `['sm']`. If you type 'x' and then Backspace, the value is unchanged.
  - **`MultiSelect at max disables unchosen options and says so`.** Use 3 options with `max: 2` and value
    `['sm', 'md']`. The option 'Large' has `aria-disabled="true"` or `data-disabled`, the text 'Up to 2' is present,
    and picking Small removes it. With `messages: {maxChoices: 'Max {max}'}`, it reads 'Max 2'.
  - **`MultiSelect over max still removes`** (Review Focus 4). Use `max: 1` and value `['sm', 'lg']`. Both chips show,
    and removing one writes the rest.
  - **`MultiSelect shows an unknown or inactive chosen value`** (Review Focus 3). Use options with Ann inactive and value
    `['ann', 'zz']`. The chips read 'Ann (inactive)' and 'zz', and the open list has no option named 'Ann'.
  - **`MultiSelect reads a messy bound value`** (Review Focus 5). From `['sm', 'sm', 3, null]`, there's one Small chip.
    Picking Large writes `['sm', 'lg']`.
  - **`MultiSelect is disabled`.** With `disabled: true`, the combobox is disabled and so are the chips' remove
    buttons.
  - **form.test.tsx: `does not submit on Enter in a MultiSelect`.** Test it both with the list closed and with it open
    after `{ArrowDown}{Enter}`. In the open case the value gains the highlighted option. In both cases `actions` is
    `[]`.
  - **accessibility.test.tsx:** add `['MultiSelect', {options}, 'combobox']`.
- [ ] **Step 2: Run the tests, and check they fail.** The test for the family names list should fail first.
- [ ] **Step 3: Implement** the API, the view and the registration, as described above.
- [ ] **Step 4: Run** `npx vitest run packages/core`. Everything should pass except the catalog and instructions
  snapshots and the docs-pages test, which Task 4 updates.
- [ ] **Step 5: Commit** with the message "MultiSelect: several of many choices, searchable".

### Task 4: Samples, docs, snapshots, CHANGELOG

**Files:**
- Create: `packages/core/samples/chakra/MultiSelect.json`, in Select.json's shape, with two samples:
  - **"Assigned to":** options bound to `/team`, with 8 people, some with a `description` and one `inactive`. The value
    is `/assignees`, set to `["ann", "ben"]`, where ann is the inactive one. The placeholder is "Add a person".
  - **"Crew (up to 3)":** literal options, `max: 3`, and the value `["cara"]`.
- Modify: `packages/core/samples/chakra/Select.json`. Give the "Options from the data model" sample a third team that
  is `"inactive": true`.
- Run `npx vitest run -u packages/core/test/catalog-snapshot.test.ts` and
  `npx vitest run scripts/docs-pages.test.ts -u`. Read the diffs: only Select's text and the new MultiSelect should
  change.
- Modify: `CHANGELOG.md`. Add a new top section, `## Unreleased`, with two entries:
  - **Select can be searched.** It's now Chakra's combobox, not the browser's dropdown, and its props and value don't
    change. It has a clear button, and options can be `inactive`.
  - **MultiSelect** picks several of many choices: an array of strings in pick order, with chips, search, `max`, and
    the new `messages`. Asked for by roux.
- Modify: `docs/guides/providers.md`, wherever `messages` is described, to add the four new texts.
- Check `docs/guides/forms.md:58`. Its note that Enter doesn't submit from a Select still holds, so add "or a
  MultiSelect" there.

- [ ] **Step 1:** write the samples. **Step 2:** update the snapshots and docs pages and review the diffs. **Step 3:**
  write the CHANGELOG and guide edits.
- [ ] **Step 4: Run** `npm run build && npm test && npm run lint && npm run typecheck && npm run format:check`.
  Everything should pass.
- [ ] **Step 5: Commit** with the message "MultiSelect and searchable Select: samples, docs, CHANGELOG".

### After the tasks (controller)

- **Gallery check:** run `npm run build`, then open `http://localhost:5179/#/MultiSelect` and `#/Select` in the
  browser pane. Pick, search, Escape (the typed text is dropped), Backspace, check max, and try light and dark modes.
- **Push** to main. Then tell roux that it can try main in Roux The Day before a release.
