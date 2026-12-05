<!-- Generated from the catalog by scripts/docs-components.ts; edit the catalog or that script, not this page. -->

# Layout

Components that arrange other components: rows, columns, grids, cards, and sections the user switches between or expands.

!!! note "On every component"
    Every component also takes `visible` and `weight`:

    - `visible` (boolean or binding): false leaves the component off the screen, with everything inside it. Bind it to show the component only while the data says so; see [Getting Started](../guides/getting-started.md#showing-a-component-only-when-the-data-says-so).
    - `weight` (number): inside a Row or Column, a child with a weight grows by that factor.

## Row

Arranges its children in a horizontal row that wraps when it runs out of space.

**When to use it:** lines up a few items side by side; it can also repeat one child per item of a data list.

| Property | Type | Description |
| --- | --- | --- |
| `children` (required) | string[] (bindable) | The children, side by side: ids of components, or a template that makes one child per item of a data list. |
| `gap` | "sm", "md", "lg" | The space between children: "sm", "md" (default) or "lg". |
| `align` | "start", "center", "end", "stretch" | How children line up across the main axis (default "stretch"). |
| `justify` | "start", "center", "end", "spaceBetween", "spaceAround", "spaceEvenly", "stretch" | How children are spread along the main axis (default "start"). Use "spaceBetween" to push items to the edges. |

[Live example](../../gallery/#/Row){ .md-button }

## Column

Stacks its children vertically.

**When to use it:** stacks items top to bottom; it can also repeat one child per item of a data list.

| Property | Type | Description |
| --- | --- | --- |
| `children` (required) | string[] (bindable) | The children, stacked top to bottom: ids of components, or a template that makes one child per item of a data list. |
| `gap` | "sm", "md", "lg" | The space between children: "sm", "md" (default) or "lg". |
| `align` | "start", "center", "end", "stretch" | How children line up across the main axis (default "stretch"). |
| `justify` | "start", "center", "end", "spaceBetween", "spaceAround", "spaceEvenly", "stretch" | How children are spread along the main axis (default "start"). Use "spaceBetween" to push items to the edges. |

[Live example](../../gallery/#/Column){ .md-button }

## Grid

Lays out like items in even columns.

**When to use it:** many like items (tiles, cards) in even columns.

| Property | Type | Description |
| --- | --- | --- |
| `children` (required) | string[] (bindable) | The items, all of the same kind: tiles, cards, short summaries. |
| `columns` | 2 or 3 or 4 | The most columns to use, 2 to 4 (default 2). The grid uses fewer when the space is narrow, down to one. |
| `gap` | "sm", "md", "lg" | The space between children: "sm", "md" (default) or "lg". |

[Live example](../../gallery/#/Grid){ .md-button }

## Card

A bordered panel that groups related content under an optional title, with optional action buttons in the footer or the header.

**When to use it:** groups related content under a title, with its buttons in actions as its footer, or in its header with actionsPlacement "header"; a tone border is quiet, so also state the reason in text.

| Property | Type | Description |
| --- | --- | --- |
| `child` (required) | string | Id of the one component shown inside. |
| `title` | string (bindable) | The container's heading. |
| `description` | string (bindable) | Supporting text under the title. |
| `actions` | string[] (bindable) | Ids of Buttons shown as the container's actions. |
| `tone` | "neutral", "info", "success", "warning", "error" or object[] | Colours the card border: "success", "warning", "error" or "info". Default "neutral", the plain border. Can follow the data with if/then rules. |
| `actionsPlacement` | "footer", "header" | Where the action buttons go: "footer" (default) after the content, or "header" in the title row, for a card whose actions are always in reach. |

[Live example](../../gallery/#/Card){ .md-button }

## Tabs

Shows one section at a time, chosen from a row of tab headings.

**When to use it:** sections of which exactly one shows at a time.

| Property | Type | Description |
| --- | --- | --- |
| `items` (required) | object[] | The tabs, each {"title", "child"}, as a literal array. Each child id is used once. |

[Live example](../../gallery/#/Tabs){ .md-button }

## Accordion

Sections the user expands and collapses, all closed at first.

**When to use it:** secondary detail the user opens on demand.

| Property | Type | Description |
| --- | --- | --- |
| `items` (required) | object[] | The sections, each {"title", "child"}, as a literal array. Each child id is used once. |
| `multiple` | boolean | true lets several sections be open at once; by default opening one closes the others. |

[Live example](../../gallery/#/Accordion){ .md-button }

## Divider

A thin line between groups of content.

**When to use it:** separates groups.

| Property | Type | Description |
| --- | --- | --- |
| `orientation` | "horizontal", "vertical" | "horizontal" (default) separates things above and below; "vertical" separates things side by side. |

[Live example](../../gallery/#/Divider){ .md-button }
