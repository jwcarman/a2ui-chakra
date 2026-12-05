<!-- Generated from the catalog by scripts/docs-components.ts; edit the catalog or that script, not this page. -->

# Inputs

Components the user fills in or presses. Every input writes its value to the data model at the path its `value` binds, and a Form gathers fields with the Buttons that submit them. See [Forms & Validation](../guides/forms.md) for rules and errors.

!!! note "On every component"
    Every component also takes `visible` and `weight`:

    - `visible` (boolean or binding): false leaves the component off the screen, with everything inside it. Bind it to show the component only while the data says so; see [Getting Started](../guides/getting-started.md#showing-a-component-only-when-the-data-says-so).
    - `weight` (number): inside a Row or Column, a child with a weight grows by that factor.

## TextField

A box the user types text into.

**When to use it:** for text, on one line or several.

| Property | Type | Description |
| --- | --- | --- |
| `label` (required) | string (bindable) | What the input is for, shown above it, e.g. "Email". |
| `value` (required) | string (bindable) | Bind it to the data model, e.g. {"@path": "/form/name"}; the text typed is written there. |
| `description` | string (bindable) | Helper text shown below the input; the first check error replaces it while the input is invalid. |
| `disabled` | boolean (bindable) | True to disable the input: it cannot be changed or focused. |
| `@checks` | object[] | Validation checks. Put the error message in each check. |
| `@accessibility` | object | Attributes to enhance accessibility when using assistive technologies like screen readers or model understanding. |
| `action` | object | Sent after each change, once the new value is written. Leave it out unless every change should reach you; a Button usually sends the form. |
| `placeholder` | string (bindable) | Shown in the empty field, e.g. "you@example.com". |
| `type` | "text", "email", "password", "multiline", "tel", "url" | "text" (default), "email", "password" (hides what is typed), "multiline" (a taller box for longer text), "tel" (a phone number, written as E.164 such as "+16145550142") or "url" (a web address starting with https://, or http://). A tel, email or url field checks what is typed and shows a message when it is not one; a form is not sent while it does. |

[Live example](../../gallery/#/TextField){ .md-button }

## NumberInput

An exact number with plus and minus steppers.

**When to use it:** for an exact number.

| Property | Type | Description |
| --- | --- | --- |
| `label` (required) | string (bindable) | What the input is for, shown above it, e.g. "Email". |
| `value` (required) | number (bindable) | Bind it to the data model, e.g. {"@path": "/form/name"}; a number is written there, and null when the box is emptied. Use it for an exact number, typed or stepped. |
| `description` | string (bindable) | Helper text shown below the input; the first check error replaces it while the input is invalid. |
| `disabled` | boolean (bindable) | True to disable the input: it cannot be changed or focused. |
| `@checks` | object[] | Validation checks. Put the error message in each check. |
| `@accessibility` | object | Attributes to enhance accessibility when using assistive technologies like screen readers or model understanding. |
| `action` | object | Sent after each change, once the new value is written. Leave it out unless every change should reach you; a Button usually sends the form. |
| `min` | number | The smallest allowed value. |
| `max` | number | The largest allowed value. |
| `step` | number | How much the steppers add or take away; default 1. |
| `format` | "integer", "decimal", "currency", "percent", "compact" | How the number is shown, as everywhere: "integer", "decimal", "currency", "percent" (a fraction: 0.25 is 25%) or "compact" (edited in full, since "1.2K" cannot be typed back). |

[Live example](../../gallery/#/NumberInput){ .md-button }

## MoneyInput

An amount of money typed in its currency.

**When to use it:** for an amount of money.

| Property | Type | Description |
| --- | --- | --- |
| `label` (required) | string (bindable) | What the input is for, shown above it, e.g. "Email". |
| `value` (required) | string or number or boolean or any[] or object (bindable) | Bind it to the data model, e.g. {"@path": "/price"}; the amount typed is written there as {"minorUnits", "currency"} in whole minor units ({"minorUnits": 15050, "currency": "USD"} is $150.50), and null while the box is empty or holds no amount. A check on the number binds to its minorUnits, e.g. {"@path": "/price/minorUnits"}. |
| `description` | string (bindable) | Helper text shown below the input; the first check error replaces it while the input is invalid. |
| `disabled` | boolean (bindable) | True to disable the input: it cannot be changed or focused. |
| `@checks` | object[] | Validation checks. Put the error message in each check. |
| `@accessibility` | object | Attributes to enhance accessibility when using assistive technologies like screen readers or model understanding. |
| `action` | object | Sent after each change, once the new value is written. Leave it out unless every change should reach you; a Button usually sends the form. |
| `currency` | string | The ISO 4217 code of the amount typed, e.g. "EUR", used while the bound value has none of its own; default the app's currency. |
| `min` | number | The smallest allowed amount, in minor units: 0 refuses a negative amount, 1000 is $10.00. Leave it out where the app has its own rules for the field. |
| `max` | number | The largest allowed amount, in minor units. |

[Live example](../../gallery/#/MoneyInput){ .md-button }

## Slider

A rough amount chosen by dragging along a range.

**When to use it:** for a rough amount on a scale.

| Property | Type | Description |
| --- | --- | --- |
| `label` (required) | string (bindable) | What the input is for, shown above it, e.g. "Email". |
| `value` (required) | number (bindable) | Bind it to the data model, e.g. {"@path": "/form/name"}; the number chosen is written there. |
| `max` (required) | number | The largest value. |
| `description` | string (bindable) | Helper text shown below the input; the first check error replaces it while the input is invalid. |
| `disabled` | boolean (bindable) | True to disable the input: it cannot be changed or focused. |
| `@checks` | object[] | Validation checks. Put the error message in each check. |
| `@accessibility` | object | Attributes to enhance accessibility when using assistive technologies like screen readers or model understanding. |
| `action` | object | Sent after each change, once the new value is written. Leave it out unless every change should reach you; a Button usually sends the form. |
| `min` | number | The smallest value; default 0. |
| `step` | number | How much one step moves the value; default 1. |
| `showValue` | boolean | true shows the current value beside the label. |

[Live example](../../gallery/#/Slider){ .md-button }

## DateTimeInput

A picker for a date, a time or both.

**When to use it:** for a date, a time, or both.

| Property | Type | Description |
| --- | --- | --- |
| `label` (required) | string (bindable) | What the input is for, shown above it, e.g. "Email". |
| `value` (required) | string (bindable) | Bind it to the data model, e.g. {"@path": "/form/name"}; an ISO 8601 text is written there: "2026-12-03" for a date, "09:30" for a time, "2026-12-03T09:30" for both. |
| `description` | string (bindable) | Helper text shown below the input; the first check error replaces it while the input is invalid. |
| `disabled` | boolean (bindable) | True to disable the input: it cannot be changed or focused. |
| `@checks` | object[] | Validation checks. Put the error message in each check. |
| `@accessibility` | object | Attributes to enhance accessibility when using assistive technologies like screen readers or model understanding. |
| `action` | object | Sent after each change, once the new value is written. Leave it out unless every change should reach you; a Button usually sends the form. |
| `type` | "date", "time", "datetime" | "date" (default), "time" or "datetime". |
| `min` | string (bindable) | The earliest allowed value, in the same format as the value. |
| `max` | string (bindable) | The latest allowed value, in the same format as the value. |

[Live example](../../gallery/#/DateTimeInput){ .md-button }

## Checkbox

A tick box for a yes or no answer.

**When to use it:** for agreeing to one thing.

| Property | Type | Description |
| --- | --- | --- |
| `label` (required) | string (bindable) | What the input is for, shown above it, e.g. "Email". |
| `value` (required) | boolean (bindable) | Bind it to the data model, e.g. {"@path": "/form/name"}; true is ticked. Use it for agreeing to something or ticking an item in a form that is submitted. |
| `description` | string (bindable) | Helper text shown below the input; the first check error replaces it while the input is invalid. |
| `disabled` | boolean (bindable) | True to disable the input: it cannot be changed or focused. |
| `@checks` | object[] | Validation checks. Put the error message in each check. |
| `@accessibility` | object | Attributes to enhance accessibility when using assistive technologies like screen readers or model understanding. |
| `action` | object | Sent after each change, once the new value is written. Leave it out unless every change should reach you; a Button usually sends the form. |

[Live example](../../gallery/#/Checkbox){ .md-button }

## Switch

An on/off setting.

**When to use it:** for turning a setting on or off.

| Property | Type | Description |
| --- | --- | --- |
| `label` (required) | string (bindable) | What the input is for, shown above it, e.g. "Email". |
| `value` (required) | boolean (bindable) | Bind it to the data model, e.g. {"@path": "/form/name"}; true is on. Use it for a setting that applies at once. |
| `description` | string (bindable) | Helper text shown below the input; the first check error replaces it while the input is invalid. |
| `disabled` | boolean (bindable) | True to disable the input: it cannot be changed or focused. |
| `@checks` | object[] | Validation checks. Put the error message in each check. |
| `@accessibility` | object | Attributes to enhance accessibility when using assistive technologies like screen readers or model understanding. |
| `action` | object | Sent after each change, once the new value is written. Leave it out unless every change should reach you; a Button usually sends the form. |

[Live example](../../gallery/#/Switch){ .md-button }

## PinInput

A short code entered one character per box.

**When to use it:** for a short code.

| Property | Type | Description |
| --- | --- | --- |
| `label` (required) | string (bindable) | What the input is for, shown above it, e.g. "Email". |
| `value` (required) | string (bindable) | Bind it to the data model, e.g. {"@path": "/form/name"}; the characters typed so far are written there as one string. Use it only for a short code, such as a one-time password. |
| `description` | string (bindable) | Helper text shown below the input; the first check error replaces it while the input is invalid. |
| `disabled` | boolean (bindable) | True to disable the input: it cannot be changed or focused. |
| `@checks` | object[] | Validation checks. Put the error message in each check. |
| `@accessibility` | object | Attributes to enhance accessibility when using assistive technologies like screen readers or model understanding. |
| `action` | object | Sent after each change, once the new value is written. Leave it out unless every change should reach you; a Button usually sends the form. |
| `length` | number | How many characters the code has, 4 to 8; default 6. |
| `mask` | boolean | true hides the characters as they are typed. |

[Live example](../../gallery/#/PinInput){ .md-button }

## Rating

A star rating.

**When to use it:** for stars.

| Property | Type | Description |
| --- | --- | --- |
| `label` (required) | string (bindable) | What the input is for, shown above it, e.g. "Email". |
| `value` (required) | number (bindable) | Bind it to the data model, e.g. {"@path": "/form/name"}; the number of stars chosen is written there. |
| `description` | string (bindable) | Helper text shown below the input; the first check error replaces it while the input is invalid. |
| `disabled` | boolean (bindable) | True to disable the input: it cannot be changed or focused. |
| `@checks` | object[] | Validation checks. Put the error message in each check. |
| `@accessibility` | object | Attributes to enhance accessibility when using assistive technologies like screen readers or model understanding. |
| `action` | object | Sent after each change, once the new value is written. Leave it out unless every change should reach you; a Button usually sends the form. |
| `count` | number | How many stars, 1 to 10; default 5. |

[Live example](../../gallery/#/Rating){ .md-button }

## TagsInput

A list of short entries the user types and confirms one at a time.

**When to use it:** for free-form entries.

| Property | Type | Description |
| --- | --- | --- |
| `label` (required) | string (bindable) | What the input is for, shown above it, e.g. "Email". |
| `value` (required) | string[] (bindable) | Bind it to the data model, e.g. {"@path": "/form/name"}; the entries are written there as an array of strings. Use it for a free-form list of short entries, when the choices are not known in advance. |
| `description` | string (bindable) | Helper text shown below the input; the first check error replaces it while the input is invalid. |
| `disabled` | boolean (bindable) | True to disable the input: it cannot be changed or focused. |
| `@checks` | object[] | Validation checks. Put the error message in each check. |
| `@accessibility` | object | Attributes to enhance accessibility when using assistive technologies like screen readers or model understanding. |
| `action` | object | Sent after each change, once the new value is written. Leave it out unless every change should reach you; a Button usually sends the form. |
| `placeholder` | string (bindable) | Shown in the empty box, e.g. "Add a label". |
| `max` | number | The most entries allowed. |

[Live example](../../gallery/#/TagsInput){ .md-button }

## RadioGroup

One choice from a few, all visible.

**When to use it:** for one of a few choices, all shown.

| Property | Type | Description |
| --- | --- | --- |
| `label` (required) | string (bindable) | What the input is for, shown above it, e.g. "Email". |
| `value` (required) | string (bindable) | Bind it to the data model, e.g. {"@path": "/form/name"}; the chosen option's value is written there. Use it when the user should see every choice at once. |
| `options` (required) | object[] (bindable) | The choices, in order. Each is {"label", "value", "description"?}, or a binding like {"@path": "/sizes"} to such an array. |
| `description` | string (bindable) | Helper text shown below the input; the first check error replaces it while the input is invalid. |
| `disabled` | boolean (bindable) | True to disable the input: it cannot be changed or focused. |
| `@checks` | object[] | Validation checks. Put the error message in each check. |
| `@accessibility` | object | Attributes to enhance accessibility when using assistive technologies like screen readers or model understanding. |
| `action` | object | Sent after each change, once the new value is written. Leave it out unless every change should reach you; a Button usually sends the form. |

[Live example](../../gallery/#/RadioGroup){ .md-button }

## Select

One choice from a long list, in a box the user can search.

**When to use it:** for one of many choices.

| Property | Type | Description |
| --- | --- | --- |
| `label` (required) | string (bindable) | What the input is for, shown above it, e.g. "Email". |
| `value` (required) | string (bindable) | Bind it to the data model, e.g. {"@path": "/form/name"}; the chosen option's value is written there. Use it for one choice from a long list (more than 6); the user can search it by typing. |
| `options` (required) | object[] (bindable) | The choices, in order. Each is {"label", "value", "description"?, "inactive"?}, or a binding like {"@path": "/people"} to such an array. An inactive option is not offered, but still shows when it is already chosen. |
| `description` | string (bindable) | Helper text shown below the input; the first check error replaces it while the input is invalid. |
| `disabled` | boolean (bindable) | True to disable the input: it cannot be changed or focused. |
| `@checks` | object[] | Validation checks. Put the error message in each check. |
| `@accessibility` | object | Attributes to enhance accessibility when using assistive technologies like screen readers or model understanding. |
| `action` | object | Sent after each change, once the new value is written. Leave it out unless every change should reach you; a Button usually sends the form. |
| `placeholder` | string (bindable) | Shown while nothing is chosen, e.g. "Choose a country". |

[Live example](../../gallery/#/Select){ .md-button }

## SegmentedControl

Switches between a few views or modes.

**When to use it:** for a view or mode.

| Property | Type | Description |
| --- | --- | --- |
| `label` (required) | string (bindable) | What the input is for, shown above it, e.g. "Email". |
| `value` (required) | string (bindable) | Bind it to the data model, e.g. {"@path": "/form/name"}; the chosen option's value is written there. |
| `options` (required) | object[] (bindable) | 2 to 5 short choices shown side by side, e.g. "Monthly" and "Yearly". Each is {"label", "value", "description"?}, or a binding like {"@path": "/sizes"} to such an array. |
| `description` | string (bindable) | Helper text shown below the input; the first check error replaces it while the input is invalid. |
| `disabled` | boolean (bindable) | True to disable the input: it cannot be changed or focused. |
| `@checks` | object[] | Validation checks. Put the error message in each check. |
| `@accessibility` | object | Attributes to enhance accessibility when using assistive technologies like screen readers or model understanding. |
| `action` | object | Sent after each change, once the new value is written. Leave it out unless every change should reach you; a Button usually sends the form. |

[Live example](../../gallery/#/SegmentedControl){ .md-button }

## CheckboxGroup

Any number of choices from a list.

**When to use it:** for several of a few choices.

| Property | Type | Description |
| --- | --- | --- |
| `label` (required) | string (bindable) | What the input is for, shown above it, e.g. "Email". |
| `value` (required) | string[] (bindable) | Bind it to the data model, e.g. {"@path": "/form/name"}; the values of the ticked options are written there as an array of strings. |
| `options` (required) | object[] (bindable) | The choices, in order. Each is {"label", "value", "description"?}, or a binding like {"@path": "/sizes"} to such an array. |
| `description` | string (bindable) | Helper text shown below the input; the first check error replaces it while the input is invalid. |
| `disabled` | boolean (bindable) | True to disable the input: it cannot be changed or focused. |
| `@checks` | object[] | Validation checks. Put the error message in each check. |
| `@accessibility` | object | Attributes to enhance accessibility when using assistive technologies like screen readers or model understanding. |
| `action` | object | Sent after each change, once the new value is written. Leave it out unless every change should reach you; a Button usually sends the form. |
| `variant` | "list", "chips" | "list" (default) shows ticked boxes in a column; "chips" shows toggle buttons side by side. |

[Live example](../../gallery/#/CheckboxGroup){ .md-button }

## MultiSelect

Several choices from a long list: the chosen ones show as chips above a box the user can search.

**When to use it:** for several of many choices.

| Property | Type | Description |
| --- | --- | --- |
| `label` (required) | string (bindable) | What the input is for, shown above it, e.g. "Email". |
| `value` (required) | string[] (bindable) | Bind it to the data model, e.g. {"@path": "/form/name"}; the chosen options' values are written there as an array of strings, in the order chosen. |
| `options` (required) | object[] (bindable) | The choices, in order. Each is {"label", "value", "description"?, "inactive"?}, or a binding like {"@path": "/people"} to such an array. An inactive option is not offered, but still shows when it is already chosen. |
| `description` | string (bindable) | Helper text shown below the input; the first check error replaces it while the input is invalid. |
| `disabled` | boolean (bindable) | True to disable the input: it cannot be changed or focused. |
| `@checks` | object[] | Validation checks. Put the error message in each check. |
| `@accessibility` | object | Attributes to enhance accessibility when using assistive technologies like screen readers or model understanding. |
| `action` | object | Sent after each change, once the new value is written. Leave it out unless every change should reach you; a Button usually sends the form. |
| `placeholder` | string (bindable) | Shown in the search box, e.g. "Add a person". |
| `max` | number | The most choices allowed. |

[Live example](../../gallery/#/MultiSelect){ .md-button }

## Fieldset

Related inputs grouped under a title.

**When to use it:** groups related inputs under a title.

| Property | Type | Description |
| --- | --- | --- |
| `title` (required) | string (bindable) | The heading of the group, e.g. "Shipping address". |
| `children` (required) | string[] (bindable) | The ids of the related inputs to group, in order. |
| `description` | string (bindable) | One short sentence under the title that explains the group. |
| `disabled` | boolean (bindable) | true disables every input in the group: none can be changed or focused. |

[Live example](../../gallery/#/Fieldset){ .md-button }

## Form

A form: its fields in child and its Buttons in actions. Pressing Enter in a one-line field presses the submit Button, which sends that Button's action.

**When to use it:** holds the fields of something the user submits, with its buttons in actions and the main one named as submit, so Enter in a field submits it.

| Property | Type | Description |
| --- | --- | --- |
| `submit` (required) | string | Id of the Button that submits the form: pressing Enter in a one-line field presses it. It must be inside the form, usually one of its actions; in an overlay, put the buttons in the form's actions, not the overlay's. |
| `child` (required) | string | Id of the one component shown inside. |
| `title` | string (bindable) | The container's heading. |
| `description` | string (bindable) | Supporting text under the title. |
| `actions` | string[] (bindable) | Ids of Buttons shown as the container's actions. |

[Live example](../../gallery/#/Form){ .md-button }

## Button

A button that sends an action when pressed.

**When to use it:** sends its action; use one or two for separate actions on a thing.

| Property | Type | Description |
| --- | --- | --- |
| `label` (required) | string (bindable) | What pressing it does, a short phrase, e.g. "Save". |
| `action` | object | Sent when the button is pressed. Put the data it needs in its context. Leave it out unless something should be sent, as on the trigger of an overlay, which opens it by itself. |
| `icon` | one of 59 names | An icon name from the shared list, shown before the label. |
| `variant` | "solid", "outline", "ghost" | "solid" for the main action, "outline" (default) or "ghost" for a quiet one. |
| `tone` | "neutral", "info", "success", "warning", "error" or object[] | Colours the button; "error" for an action that deletes or cancels something. Default "neutral". |
| `size` | "sm", "md", "lg" | "sm", "md" (default) or "lg". |
| `disabled` | boolean (bindable) | True to make the button unusable. |
| `@checks` | object[] | Conditions that must hold before it can be pressed, e.g. a form's submit that waits for valid fields. While any fails the button is disabled and shows that check's message. |

[Live example](../../gallery/#/Button){ .md-button }

## Menu

Several actions behind one button.

**When to use it:** several actions on one thing, behind one button.

| Property | Type | Description |
| --- | --- | --- |
| `label` (required) | string (bindable) | The text of the button that opens the menu, e.g. "Actions". |
| `items` (required) | object[] (bindable) | The actions, 8 or fewer, in order, each {"label", "action", "icon"?, "tone"?}, or a binding like {"@path": "/actions"} to such an array. |

[Live example](../../gallery/#/Menu){ .md-button }
