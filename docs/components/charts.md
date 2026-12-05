<!-- Generated from the catalog by scripts/docs-components.ts; edit the catalog or that script, not this page. -->

# Charts

The charts come in a separate package, `@jwcarman/a2ui-chakra-charts`, built on Chakra UI Charts and Recharts. Install it and add its collection to the catalog as shown below. Every chart names the fields of its rows (`x`, plus `y` or `series`), so no chart needs rows with fixed field names.

## Setup

```sh
npm install @jwcarman/a2ui-chakra-charts @jwcarman/a2ui-chakra @chakra-ui/charts recharts
```

```ts
// catalog.ts (shared with the agent server)
import {defineChakraCatalog} from '@jwcarman/a2ui-chakra/catalog';
import {charts} from '@jwcarman/a2ui-chakra-charts/catalog';
export const myCatalog = defineChakraCatalog({id: 'https://myapp.example/catalog/v1', extensions: [charts]});

// browser
import {createChakraCatalog} from '@jwcarman/a2ui-chakra';
import {chartsUi} from '@jwcarman/a2ui-chakra-charts';
const catalog = createChakraCatalog(myCatalog, [chartsUi]);
```

- `@jwcarman/a2ui-chakra-charts`: `chartsUi`, the `Chakra*` chart implementations and `ChartFrame`.
- `@jwcarman/a2ui-chakra-charts/catalog` (React-free): the `charts` extension with the Zod APIs, the model instructions and a validator for the fields each chart names.

Every chart has the same Chart/Table toggle; the table uses the chart's own fields and `format`. Series colors come from the provider's `chartColors` (see [Providers & Settings](../guides/providers.md)); keep that a stable reference.

!!! note "On every component"
    Every component also takes `visible` and `weight`:

    - `visible` (boolean or binding): false leaves the component off the screen, with everything inside it. Bind it to show the component only while the data says so; see [Getting Started](../guides/getting-started.md#showing-a-component-only-when-the-data-says-so).
    - `weight` (number): inside a Row or Column, a child with a weight grows by that factor.

## BarChart

Bars comparing categories, with one or more series.

| Property | Type | Description |
| --- | --- | --- |
| `data` (required) | object[] (bindable) | The rows, one per category or point: an array of objects, or a binding like {"@path": "/byRegion"} to such an array in the data model. |
| `x` (required) | string | Field of each row that names the category, e.g. "region". |
| `series` (required) | object[] | The number fields to draw (at most 4): the row field and a label for each. |
| `title` | string (bindable) | Title shown above the chart. |
| `description` | string (bindable) | Supporting text under the title, e.g. what the figures cover. |
| `emptyText` | string | Shown in place of the chart when it has no rows, e.g. "No deals closed yet". Defaults to "No data yet". |
| `stacked` | boolean | True to stack the series so each bar is their total. |
| `orientation` | "horizontal", "vertical" | "vertical" draws columns (default); "horizontal" draws bars from the left, best for long names. |
| `format` | "integer", "decimal", "currency", "percent", "compact", "money" | How values are shown. "percent" reads fractions: 0.25 is shown as 25%. currency is a plain number in the app's currency; for an amount with its own currency, use money, which reads {"minorUnits", "currency"}, e.g. {"minorUnits": 15000, "currency": "USD"} is $150.00. Under money every value of the chart is money in one currency. |

[Live example](../../gallery/#/BarChart){ .md-button }

## DonutChart

A ring showing how one whole splits into 6 slices or fewer.

| Property | Type | Description |
| --- | --- | --- |
| `data` (required) | object[] (bindable) | The rows, one per category or point: an array of objects, or a binding like {"@path": "/share"} to such an array in the data model. |
| `x` (required) | string | Field of each row that names the slice. |
| `y` (required) | string | Field of each row that holds the slice size, a number that is not negative. |
| `title` | string (bindable) | Title shown above the chart. |
| `description` | string (bindable) | Supporting text under the title, e.g. what the figures cover. |
| `emptyText` | string | Shown in place of the chart when it has no rows, e.g. "No deals closed yet". Defaults to "No data yet". |
| `format` | "integer", "decimal", "currency", "percent", "compact", "money" | How values are shown. "percent" reads fractions: 0.25 is shown as 25%. currency is a plain number in the app's currency; for an amount with its own currency, use money, which reads {"minorUnits", "currency"}, e.g. {"minorUnits": 15000, "currency": "USD"} is $150.00. Under money every value of the chart is money in one currency. |

[Live example](../../gallery/#/DonutChart){ .md-button }

## LineChart

Lines showing how one to three numbers change across an ordered field such as time.

| Property | Type | Description |
| --- | --- | --- |
| `data` (required) | object[] (bindable) | The rows, one per category or point: an array of objects, or a binding like {"@path": "/trend"} to such an array in the data model. |
| `x` (required) | string | Field of each row for the horizontal axis, in order, e.g. "month". |
| `series` (required) | object[] | The number fields to draw (at most 3): the row field and a label for each. |
| `title` | string (bindable) | Title shown above the chart. |
| `description` | string (bindable) | Supporting text under the title, e.g. what the figures cover. |
| `emptyText` | string | Shown in place of the chart when it has no rows, e.g. "No deals closed yet". Defaults to "No data yet". |
| `normalize` | boolean | True to index every line to 100 at its first non-zero value, so measures on different scales can be compared by trend. The table still shows the real values. |
| `format` | "integer", "decimal", "currency", "percent", "compact", "money" | How values are shown. "percent" reads fractions: 0.25 is shown as 25%. currency is a plain number in the app's currency; for an amount with its own currency, use money, which reads {"minorUnits", "currency"}, e.g. {"minorUnits": 15000, "currency": "USD"} is $150.00. Under money every value of the chart is money in one currency. |

[Live example](../../gallery/#/LineChart){ .md-button }

## AreaChart

Filled areas showing how numbers change across an ordered field such as time, optionally stacked.

| Property | Type | Description |
| --- | --- | --- |
| `data` (required) | object[] (bindable) | The rows, one per category or point: an array of objects, or a binding like {"@path": "/trend"} to such an array in the data model. |
| `x` (required) | string | Field of each row for the horizontal axis, in order, e.g. "month". |
| `series` (required) | object[] | The number fields to draw (at most 3): the row field and a label for each. |
| `title` | string (bindable) | Title shown above the chart. |
| `description` | string (bindable) | Supporting text under the title, e.g. what the figures cover. |
| `emptyText` | string | Shown in place of the chart when it has no rows, e.g. "No deals closed yet". Defaults to "No data yet". |
| `stacked` | boolean | True to stack the series so the top edge is their total: use it for how a total is made up over time. |
| `format` | "integer", "decimal", "currency", "percent", "compact", "money" | How values are shown. "percent" reads fractions: 0.25 is shown as 25%. currency is a plain number in the app's currency; for an amount with its own currency, use money, which reads {"minorUnits", "currency"}, e.g. {"minorUnits": 15000, "currency": "USD"} is $150.00. Under money every value of the chart is money in one currency. |

[Live example](../../gallery/#/AreaChart){ .md-button }

## BarList

A ranking: items with a bar each, largest first.

| Property | Type | Description |
| --- | --- | --- |
| `data` (required) | object[] (bindable) | The rows, one per category or point: an array of objects, or a binding like {"@path": "/top"} to such an array in the data model. |
| `x` (required) | string | Field of each row that names the item. |
| `y` (required) | string | Field of each row that holds the item's number. Items are shown largest first; 15 or fewer. |
| `title` | string (bindable) | Title shown above the chart. |
| `description` | string (bindable) | Supporting text under the title, e.g. what the figures cover. |
| `emptyText` | string | Shown in place of the chart when it has no rows, e.g. "No deals closed yet". Defaults to "No data yet". |
| `format` | "integer", "decimal", "currency", "percent", "compact", "money" | How values are shown. "percent" reads fractions: 0.25 is shown as 25%. currency is a plain number in the app's currency; for an amount with its own currency, use money, which reads {"minorUnits", "currency"}, e.g. {"minorUnits": 15000, "currency": "USD"} is $150.00. Under money every value of the chart is money in one currency. |

[Live example](../../gallery/#/BarList){ .md-button }

## BarSegment

One bar split into the parts of a whole, with a legend of each value and share.

| Property | Type | Description |
| --- | --- | --- |
| `data` (required) | object[] (bindable) | The rows, one per category or point: an array of objects, or a binding like {"@path": "/mix"} to such an array in the data model. |
| `x` (required) | string | Field of each row that names the part. |
| `y` (required) | string | Field of each row that holds the part's size, a number that is not negative. 2 to 6 parts. |
| `title` | string (bindable) | Title shown above the chart. |
| `description` | string (bindable) | Supporting text under the title, e.g. what the figures cover. |
| `emptyText` | string | Shown in place of the chart when it has no rows, e.g. "No deals closed yet". Defaults to "No data yet". |
| `format` | "integer", "decimal", "currency", "percent", "compact", "money" | How values are shown. "percent" reads fractions: 0.25 is shown as 25%. currency is a plain number in the app's currency; for an amount with its own currency, use money, which reads {"minorUnits", "currency"}, e.g. {"minorUnits": 15000, "currency": "USD"} is $150.00. Under money every value of the chart is money in one currency. |

[Live example](../../gallery/#/BarSegment){ .md-button }

## ScatterChart

Points on two number axes, to see whether two measures move together.

| Property | Type | Description |
| --- | --- | --- |
| `data` (required) | object[] (bindable) | The rows, one per category or point: an array of objects, or a binding like {"@path": "/points"} to such an array in the data model. |
| `x` (required) | string | Field of each row with the number on the horizontal axis. |
| `y` (required) | string | Field of each row with the number on the vertical axis. |
| `title` | string (bindable) | Title shown above the chart. |
| `description` | string (bindable) | Supporting text under the title, e.g. what the figures cover. |
| `emptyText` | string | Shown in place of the chart when it has no rows, e.g. "No deals closed yet". Defaults to "No data yet". |
| `pointLabel` | string | Field of each row that names its point (shown on hover), e.g. "name". |
| `xFormat` | "integer", "decimal", "currency", "percent", "compact", "money" | How x values are shown. "percent" reads fractions: 0.25 is shown as 25%. currency is a plain number in the app's currency; for an amount with its own currency, use money, which reads {"minorUnits", "currency"}, e.g. {"minorUnits": 15000, "currency": "USD"} is $150.00. Under money every value of the chart is money in one currency. |
| `format` | "integer", "decimal", "currency", "percent", "compact", "money" | How y values are shown. "percent" reads fractions: 0.25 is shown as 25%. currency is a plain number in the app's currency; for an amount with its own currency, use money, which reads {"minorUnits", "currency"}, e.g. {"minorUnits": 15000, "currency": "USD"} is $150.00. Under money every value of the chart is money in one currency. |

[Live example](../../gallery/#/ScatterChart){ .md-button }

## RadarChart

Up to three series compared across 4 to 8 spokes that share one scale.

| Property | Type | Description |
| --- | --- | --- |
| `data` (required) | object[] (bindable) | The rows, one per category or point: an array of objects, or a binding like {"@path": "/profile"} to such an array in the data model. |
| `x` (required) | string | Field of each row that names the spoke, e.g. "skill". |
| `series` (required) | object[] | The number fields to draw (at most 3): the row field and a label for each. |
| `title` | string (bindable) | Title shown above the chart. |
| `description` | string (bindable) | Supporting text under the title, e.g. what the figures cover. |
| `emptyText` | string | Shown in place of the chart when it has no rows, e.g. "No deals closed yet". Defaults to "No data yet". |
| `format` | "integer", "decimal", "currency", "percent", "compact", "money" | How values are shown. "percent" reads fractions: 0.25 is shown as 25%. currency is a plain number in the app's currency; for an amount with its own currency, use money, which reads {"minorUnits", "currency"}, e.g. {"minorUnits": 15000, "currency": "USD"} is $150.00. Under money every value of the chart is money in one currency. |

[Live example](../../gallery/#/RadarChart){ .md-button }

## Sparkline

A tiny trend line with no axes, for next to a headline number.

| Property | Type | Description |
| --- | --- | --- |
| `data` (required) | object[] (bindable) | The rows, one per category or point: an array of objects, or a binding like {"@path": "/spark"} to such an array in the data model. |
| `y` (required) | string | Field of each row that holds the number to draw. |
| `title` | string (bindable) | Title shown above the chart. |
| `description` | string (bindable) | Supporting text under the title, e.g. what the figures cover. |
| `emptyText` | string | Shown in place of the chart when it has no rows, e.g. "No deals closed yet". Defaults to "No data yet". |
| `x` | string | Field of each row that orders the points, e.g. "month"; shown in the table. |
| `tone` | "neutral", "info", "success", "warning", "error" or object[] | Line color: "success" when the trend is favourable, "error" when not, "warning" for attention. Default "neutral". |
| `format` | "integer", "decimal", "currency", "percent", "compact", "money" | How values are shown. "percent" reads fractions: 0.25 is shown as 25%. currency is a plain number in the app's currency; for an amount with its own currency, use money, which reads {"minorUnits", "currency"}, e.g. {"minorUnits": 15000, "currency": "USD"} is $150.00. Under money every value of the chart is money in one currency. |

[Live example](../../gallery/#/Sparkline){ .md-button }
