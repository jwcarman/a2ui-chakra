<!-- Generated from the catalog by scripts/docs-components.ts; edit the catalog or that script, not this page. -->

# Overlays

Windows that open over the page when their trigger is pressed. Both take a bindable `open`, so the app can close one when its action worked (see [Forms & Validation](../guides/forms.md#submitting-and-closing-a-dialog-when-it-worked)).

!!! note "On every component"
    Every component also takes `visible` and `weight`:

    - `visible` (boolean or binding): false leaves the component off the screen, with everything inside it. Bind it to show the component only while the data says so; see [Getting Started](../guides/getting-started.md#showing-a-component-only-when-the-data-says-so).
    - `weight` (number): inside a Row or Column, a child with a weight grows by that factor.

## Dialog

A centred window that opens over the page when its trigger is pressed, for a short task or a confirmation. Escape or the close button closes it.

**When to use it:** a centred window, for a short task or a confirmation.

| Property | Type | Description |
| --- | --- | --- |
| `trigger` (required) | string | Id of the Button the user presses to open it. The trigger stays on the page; do not also list it elsewhere. |
| `title` (required) | string (bindable) | The overlay's heading, required: it names the overlay for screen readers. |
| `child` (required) | string | Id of the one component shown inside. |
| `description` | string (bindable) | Supporting text under the title. |
| `actions` | string[] (bindable) | Ids of Buttons shown as the container's actions. |
| `open` | boolean (bindable) | Bind it to a path, e.g. {"@path": "/ui/invite/open"}, to open and close the overlay from the data model; opening and closing it writes the path. While bound, pressing one of its actions does not close it: write false when it should close. Use a path, not a function, which cannot be written. Leave it out to open it only from its trigger. |

[Live example](../../gallery/#/Dialog){ .md-button }

## Drawer

A panel that slides in from an edge when its trigger is pressed, for longer detail than a centred window holds. Escape or the close button closes it.

**When to use it:** a panel from an edge, for longer secondary detail.

| Property | Type | Description |
| --- | --- | --- |
| `trigger` (required) | string | Id of the Button the user presses to open it. The trigger stays on the page; do not also list it elsewhere. |
| `title` (required) | string (bindable) | The overlay's heading, required: it names the overlay for screen readers. |
| `child` (required) | string | Id of the one component shown inside. |
| `description` | string (bindable) | Supporting text under the title. |
| `actions` | string[] (bindable) | Ids of Buttons shown as the container's actions. |
| `placement` | "start", "end", "bottom" | The edge it slides in from: "end" (default), "start" or "bottom". |
| `open` | boolean (bindable) | Bind it to a path, e.g. {"@path": "/ui/invite/open"}, to open and close the overlay from the data model; opening and closing it writes the path. While bound, pressing one of its actions does not close it: write false when it should close. Use a path, not a function, which cannot be written. Leave it out to open it only from its trigger. |

[Live example](../../gallery/#/Drawer){ .md-button }
