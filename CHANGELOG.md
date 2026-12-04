# Changelog

## Unreleased

- `@jwcarman/a2ui-chakra-status`: Badge, Progress (bar and circle, indeterminate when unbound), Steps, Timeline, EmptyState.
- `@jwcarman/a2ui-chakra-content`: Avatar, Blockquote, CodeBlock (copy button), Link (http, https and mailto only), DataList (literal or bound items), QrCode.
- `@jwcarman/a2ui-chakra-forms`: Switch, Select (native dropdown), NumberInput (writes numbers), PinInput, SegmentedControl, RatingGroup, TagsInput, Fieldset; every input takes `checks` and `accessibility` like the basic inputs.

## 0.1.0

First release.

- `@jwcarman/a2ui-chakra`: Chakra renderer for the complete A2UI v1.0 basic catalog (18 components) under the stock
  basic catalog id; `A2uiChakraProvider` (accent, locale, currency, chart colors, pluggable icons), `createA2uiSystem`,
  `defineCatalog` and `createChakraCatalog` for combining collections.
- `@jwcarman/a2ui-chakra-data`: Stat, Insight, DataTable.
- `@jwcarman/a2ui-chakra-charts`: Chart (bar, donut), LineChart, AreaChart, Sparkline, BarList, BarSegment, ScatterChart, RadarChart.
- Gallery site with every component, accent and light/dark controls, and a paste-your-own-messages panel.
- Seeded from `jwcarman/a2ui-agent` commit `a678bec`.
