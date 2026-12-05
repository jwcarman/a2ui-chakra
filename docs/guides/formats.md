# Formats

Components that show a number (Stat, DataTable columns, the charts and their tables) take a `format` instead of
pre-formatted text. The agent sends the number; the app decides how it reads.

| `format` | Value | Shown as (en-US, USD) | Notes |
| --- | --- | --- | --- |
| `integer` | `1234.5` | 1,235 | Rounded to a whole number. |
| `decimal` | `1234.567` | 1,234.57 | Up to two decimal places. |
| `currency` | `1234.5` | $1,235 | In the provider's `currency`, rounded to whole units. |
| `percent` | `0.256` | 25.6% | The value is a fraction: 0.25 is 25%. Up to one decimal place. |
| `compact` | `1234567` | 1.2M | Short form for large figures. |

Formatting goes through `Intl.NumberFormat`, in the `locale` and `currency` you give
[`A2uiChakraProvider`](providers.md#a2uichakraprovider). The defaults are the browser's locale and `USD`. A value that
is not a number is shown as it is.

```tsx
<A2uiChakraProvider locale="en-GB" currency="GBP">...</A2uiChakraProvider>
```

`useFormatter()` returns the same formatter, for an [extension](extending.md) that shows numbers the way the catalog does.

## Dates on chart axes

Chart axes and tooltips shorten time keys: `2025-03` reads Mar 25, `2025-Q2` reads Q2 25, and `2025-03-07` reads
Mar 7. Anything else is shown as it is. `axisLabel` does this, for an extension that labels time the same way.

## One enum

Every `format` prop uses the one shared enum, `FORMAT` from `@jwcarman/a2ui-chakra/catalog`, so an agent learns it once.
