<!-- Generated from the catalog by scripts/docs-components.ts; edit the catalog or that script, not this page. -->

# Status

Components that say where things stand: a state label, a message, progress, the steps of a process, what happened when, and what to do when there is nothing to show.

!!! note "On every component"
    Every component also takes `visible` and `weight`:

    - `visible` (boolean or binding): false leaves the component off the screen, with everything inside it. Bind it to show the component only while the data says so; see [Getting Started](../guides/getting-started.md#showing-a-component-only-when-the-data-says-so).
    - `weight` (number): inside a Row or Column, a child with a weight grows by that factor.

## Badge

A short state label shown inline with other content.

**When to use it:** a short state ("Shipped", "Overdue") inline with other content.

| Property | Type | Description |
| --- | --- | --- |
| `text` (required) | string (bindable) | A short inline label, 20 characters max: a state such as "Shipped", "Overdue" or "Paid". Never a sentence. |
| `tone` | "neutral", "info", "success", "warning", "error" or object[] | "success" for a done or healthy state, "warning" for one needing attention, "error" for a failed or late one, "info" for a notice. Default "neutral". |
| `icon` | one of 59 names | An icon name from the shared list, shown before the text. |

[Live example](../../gallery/#/Badge){ .md-button }

## Alert

A message about the screen or the user's last action.

**When to use it:** a message about the screen or the user's last action (saved, failed, cannot be undone), one per message, placed above the content it is about.

| Property | Type | Description |
| --- | --- | --- |
| `title` (required) | string (bindable) | A message about this screen or something the user just did, one short sentence: "Your changes were saved.", "This cannot be undone." Not for the state of one item. |
| `description` | string (bindable) | One or two supporting sentences: what happens next, or what to do about it. |
| `tone` | "neutral", "info", "success", "warning", "error" or object[] | "success" when something succeeded, "warning" before a risky or irreversible step, "error" when something failed, else "info". Default "info". |

[Live example](../../gallery/#/Alert){ .md-button }

## Progress

How far along one task is.

**When to use it:** how far along one task is: one per task, with value left out while the amount is unknown.

| Property | Type | Description |
| --- | --- | --- |
| `label` | string (bindable) | What is progressing, e.g. "Uploading photos". |
| `value` | number (bindable) | How far along it is, from 0 to max. Bind it to the data model, e.g. {"@path": "/done"}. Leave it out while the amount is unknown and it shows an indeterminate "working" state. |
| `max` | number | The value that means done. Default 100. |
| `tone` | "neutral", "info", "success", "warning", "error" or object[] | "success" when on track, "warning" when at risk, "error" when failing. Default "neutral". |
| `variant` | "bar", "circle" | "bar" (default) for a row of a form or list; "circle" for a compact dial. |
| `showValue` | boolean | Show the percentage of max next to the bar, or inside the circle. Default false. |

[Live example](../../gallery/#/Progress){ .md-button }

## Steps

Where the user is in a multi-step process, such as checkout.

**When to use it:** where the user is in a multi-step process.

| Property | Type | Description |
| --- | --- | --- |
| `items` (required) | object[] (bindable) | The stages of a multi-step process, in order, 7 or fewer, each {"title", "description"?}, or a binding like {"@path": "/stages"} to such an array. |
| `value` (required) | number (bindable) | Zero-based index of the step the user is on. Earlier steps show as complete; a number equal to the step count means all are complete. Bind it to the data model, e.g. {"@path": "/step"}. Read-only: it has no buttons. |

[Live example](../../gallery/#/Steps){ .md-button }

## Timeline

What happened, in order, such as the events of an order.

**When to use it:** what happened, in order.

| Property | Type | Description |
| --- | --- | --- |
| `items` (required) | object[] (bindable) | Events in the order they should read, usually oldest first, 12 or fewer, each {"title", "description"?, "time"?, "tone"?}, or a binding like {"@path": "/events"} to such an array. |

[Live example](../../gallery/#/Timeline){ .md-button }

## EmptyState

Says why nothing is shown and what to do next. Use it in place of an empty list or table.

**When to use it:** replaces an empty list or table, saying why nothing is shown, with buttons in actions for what to do next.

| Property | Type | Description |
| --- | --- | --- |
| `title` (required) | string (bindable) | What is missing, one short sentence, e.g. "No orders yet". |
| `description` | string (bindable) | Why it is empty and what to do next, one or two sentences. |
| `icon` | one of 59 names | An icon name from the shared list, shown above the title, e.g. "folder" or "search". |
| `actions` | string[] (bindable) | Ids of Buttons shown under the text, e.g. one that creates the first item. |

[Live example](../../gallery/#/EmptyState){ .md-button }
