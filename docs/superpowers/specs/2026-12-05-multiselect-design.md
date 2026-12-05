# Searchable choosers: Select becomes a combobox, and MultiSelect

Status: approved by James (2026-12-05) after a clickable prototype: a new `MultiSelect` component; Select becomes searchable; both are drawn by one
Chakra Combobox, single or multiple.

## Why

Picking several choices from a long list (people to assign, labels to apply) has no good fit today. CheckboxGroup shows
every choice at once, which fails past a handful, and TagsInput takes free text, not known choices. roux asked for it
for Roux The Day's "Assigned to" (a team list that grows), and has a working version to port:
`web/roux-web/src/form/fields/MultiSelectField.tsx` in roux (commit 14ca7b6f). roux uses CheckboxGroup until this
ships.

A long single-choice list has the same problem: Select is the browser's native dropdown, which cannot be searched.

## Approaches

- **Two catalog components, one Combobox view (chosen).** `Select` (one choice; its value is a string) and
  `MultiSelect` (several; a list of strings) each keep one value type and their own describe text. One shared view draws
  both with Chakra's Combobox, in single or multiple mode.
- **One `Combobox` component with `multiple`.** Rejected: its value would be a string or a list depending on a prop,
  harder for an agent to write and for the value annotation to type.
- **Keep the native Select and add a searchable single `Combobox` beside it.** Rejected: the agent would have to choose
  between two single choosers on a blurry rule.
- **TagsInput composed with Combobox** (chips inside the box, the TagsInput docs' example). Rejected: TagsInput is built
  for free text, shows values rather than labels, and would keep a second copy of the chosen values. Combobox's own
  `multiple` mode, with the chosen items in a separate container as its docs recommend, is the direct fit.

## Design

### The shared view

Chakra's Combobox, controlled: its `value` is the bound value (one entry for Select), `multiple` for MultiSelect.

- The search box filters the options by label, case-insensitive, as the user types. With nothing to show, the list says
  the provider's `messages.noMatches` (default "No matches").
- Each option shows its label, and its `description` under it when it has one, as RadioGroup and CheckboxGroup do.
  Chosen options show a tick.
- Options are `{label, value, description?, inactive?}`, a literal list or a binding, as today's choosers take (the
  shared option schema gains `inactive`). An inactive option (a deactivated person still assigned) is never offered,
  but a chosen one still shows, marked with `messages.inactive` (default "(inactive)"; roux sets "(deactivated)").
- A chosen value with no option shows the value itself.
- Text typed and not picked is dropped when the box is left.
- `disabled`, a disabled Fieldset, `@checks`, the app's form rules and server errors by path, and `action` work as on
  every input.

### Select

Its props and value do not change: `options`, `placeholder`, and the chosen option's value written as a string. Only its
look and its search are new.

- The box shows the chosen option's label. Typing searches; picking an option writes its value and closes the list.
- A clear button empties the choice, writing `""`, as choosing the native Select's blank option does today.
- In a Form, Enter picks the highlighted option and never submits, as the native Select never did.

### MultiSelect

```json
{"id": "assignees", "component": "MultiSelect", "label": "Assigned to",
 "value": {"@path": "/item/assignees"}, "options": {"@path": "/team"}, "placeholder": "Add a person", "max": 5}
```

- **`value`:** bound to an array of strings, the chosen options' values in the order chosen, as CheckboxGroup's. A
  missing or null value reads as nothing chosen.
- **`placeholder`:** shown in the search box. **`max`:** the most choices.
- Picking an unchosen option adds it at the end; picking a chosen (ticked) one removes it. The search text clears after
  each pick and the list stays open, so several can be picked in a row.
- The chosen values show as chips above the search box, in order. Each has its own remove button, labelled with
  `messages.remove` (default "Remove") and the chip's text, e.g. "Remove Ann Lee".
- Backspace in an empty search box removes the last chip.
- At `max`, unchosen options show as unavailable in the list, so nothing more can be added; ticked ones still remove.
  The box stays usable (a disabled box could not be focused, hiding why), and the list says `messages.maxChoices`
  (default "Up to {max}").

## Catalog, validation and docs

- MultiSelect is in the inputs family, made with `defineInput`. Its value annotation is an array of strings, as
  CheckboxGroup's; Select's is unchanged.
- The describe texts say when to use each: Select for one choice from a long list, CheckboxGroup for several from a few,
  MultiSelect for several from many.
- The provider's `messages` gains `noMatches`, `remove`, `inactive` and `maxChoices`.
- The gallery gets a MultiSelect sample (with an inactive chosen option and a `max`) and an inactive option in a Select
  sample. The components docs page and the catalog snapshot update; the forms guide's note that Enter never submits from
  a Select still holds.
- The CHANGELOG notes Select's new look: searchable, Chakra's combobox rather than the browser's dropdown.

## Non-goals

- No free text (TagsInput does that), no grouping of options, no options loaded from the server as the user types (the
  options are all in the data model).

## Left to the builder

- The chip and list styling, within the catalog's look (Chakra's Combobox and Tag).
- Exact describe-text wording.
