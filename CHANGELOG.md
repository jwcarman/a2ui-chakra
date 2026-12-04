# Changelog

## Unreleased

- `@jwcarman/a2ui-chakra`: an opt-in `layout` collection with **Grid**: like items (tiles, cards) in even columns, at
  most `columns` (2-4), fewer when the grid's own container is narrow. Add `layout` to `defineCatalog` and `layoutUi`
  to `createChakraCatalog`; without them a catalog has the 18 basic components as before.
- `@jwcarman/a2ui-chakra-status`: **Alert**, a message about the screen or the user's last action, toned info, good,
  warning or bad.
- `@jwcarman/a2ui-chakra-data`: Insight's description now says it is for a finding about the data shown (Alert covers
  other messages).
- Design: the A2UI basic catalog is treated as a starting point, not a contract. Later releases may reshape basic
  components where a Chakra-shaped design is more useful; the A2UI protocol itself is unchanged.

## 0.1.1

- `@jwcarman/a2ui-chakra-charts`: BarList bars are a light tint (25% opacity) of the first chart color whatever the
  color is named. They used Chakra's `.subtle` shade only when the color ended in `.solid`, so an app's own color names
  (such as `series.spruce`) drew full-strength bars behind the labels.

## 0.1.0

First release.

- `@jwcarman/a2ui-chakra`: Chakra renderer for the complete A2UI v1.0 basic catalog (18 components) under the stock
  basic catalog id; `A2uiChakraProvider` (accent, locale, currency, chart colors, pluggable icons), `createA2uiSystem`,
  `defineCatalog` and `createChakraCatalog` for combining collections.
- `@jwcarman/a2ui-chakra-data`: Stat, Insight, DataTable.
- `@jwcarman/a2ui-chakra-charts`: Chart (bar, donut), LineChart, AreaChart, Sparkline, BarList, BarSegment, ScatterChart, RadarChart.
- `@jwcarman/a2ui-chakra-status`: Badge, Progress (bar and circle, indeterminate when unbound), Steps, Timeline, EmptyState.
- `@jwcarman/a2ui-chakra-content`: Avatar, Blockquote, CodeBlock (copy button), Link (http, https and mailto only), DataList (literal or bound items), QrCode.
- `@jwcarman/a2ui-chakra-forms`: Switch, Select (native dropdown), NumberInput (writes numbers), PinInput, SegmentedControl, RatingGroup, TagsInput, Fieldset; every input takes `checks` and `accessibility` like the basic inputs. Switch and SegmentedControl take an optional `action` sent after each change; SegmentedControl requires a `label` (`hideLabel` hides it visually).
- `@jwcarman/a2ui-chakra-navigation`: Accordion, Breadcrumb (last item is the current page), Pagination (writes the bound page, then sends its action), Menu (danger items in red), Drawer (start, end or bottom).
- Gallery site with every component, accent and light/dark controls, and a paste-your-own-messages panel.
- Seeded from `jwcarman/a2ui-agent` commit `a678bec`.
