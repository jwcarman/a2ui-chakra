<!-- Generated from the catalog by scripts/docs-components.ts; edit the catalog or that script, not this page. -->

# Data

Components that show figures and records: headline numbers, and rows of records as a formatted table. Number columns use the shared [formats](../guides/formats.md).

!!! note "On every component"
    Every component also takes `visible` and `weight`:

    - `visible` (boolean or binding): false leaves the component off the screen, with everything inside it. Bind it to show the component only while the data says so; see [Getting Started](../guides/getting-started.md#showing-a-component-only-when-the-data-says-so).
    - `weight` (number): inside a Row or Column, a child with a weight grows by that factor.

## Stat

One headline number with a label, for a row of key figures.

**When to use it:** one headline figure with a label, for a row of key numbers; give it a number value and a format rather than pre-formatted text, and use change with trend for a comparison.

| Property | Type | Description |
| --- | --- | --- |
| `label` (required) | string (bindable) | Short caption above the value, e.g. "Open orders". |
| `value` (required) | string (bindable) or number (bindable) | The headline: a number, shown with format, or short text of 16 characters max such as "6.1 days". Never a sentence. May be bound with {"@path": "/some/path"} to a number or string in the data model. |
| `format` | "integer", "decimal", "currency", "percent", "compact", "money" | How to show the value: integer, decimal, currency, percent or compact read a number; money reads an amount bound from the data model. currency is a plain number in the app's currency; for an amount with its own currency, use money, which reads {"minorUnits", "currency"}, e.g. {"minorUnits": 15000, "currency": "USD"} is $150.00. A value its format cannot read is shown as it is. |
| `description` | string (bindable) | Supporting line under the value, e.g. "Since Monday". |
| `change` | string (bindable) | A short comparison with its own figure, shown with an arrow under the value: "vs 1,110 last year", "+12.4% vs 2024". Never a single word like "up", and do not repeat the value. Set trend with it. |
| `trend` | "up", "down", "flat" or object[] | Arrow direction for change: "up", "down" or "flat", or a list of {"if", "then"} rules. Its colour follows tone: up with tone "success" is green, down with tone "error" is red. |
| `tone` | "neutral", "info", "success", "warning", "error" or object[] | Colours the value and the change: "success" for an improving figure, "error" for a worsening one, "warning" for one needing attention. Default "neutral". |

[Live example](../../gallery/#/Stat){ .md-button }

## DataTable

Rows of records shown as a table, with formatted columns.

**When to use it:** rows of records: put the rows in the data model and bind data to them with {"@path": "/..."}, then list columns as {key, label, align?, format?, labels?, tones?, emptyText?} where every key is a field of the rows; format numeric columns with format and right-align them.

| Property | Type | Description |
| --- | --- | --- |
| `data` (required) | object[] (bindable) | The rows, 15 or fewer: an array of objects keyed by column key, or a binding like {"@path": "/orders"} to such an array in the data model. |
| `columns` (required) | object[] | The columns, in display order. Every key must be a field of the rows. |
| `title` | string (bindable) | Title shown above the table. |
| `highlightRow` | number | Zero-based index of the row to emphasise. |

[Live example](../../gallery/#/DataTable){ .md-button }
