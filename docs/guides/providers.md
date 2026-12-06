# Providers & Settings

## A2uiChakraProvider

Mount `A2uiChakraProvider` once, above every surface. It mounts its own `ChakraProvider`, so an app that already has a
Chakra setup should pass its own system with `system={theirSystem}`.

Components take their palette (primary buttons, selected tabs, focus rings) from the app's own
`colorPalette`, as any Chakra component does. Set it on `html`, so dialogs, drawers and menus, which render at the end
of the page, follow it too:

```tsx
const TEAL = createA2uiSystem({globalCss: {html: {colorPalette: 'teal'}}}); // a module constant, made once

<A2uiChakraProvider system={TEAL}>
```

With none set, Chakra's default (gray) applies.

```tsx
const mySystem = createA2uiSystem({theme: {tokens: {fonts: {body: {value: 'Inter, sans-serif'}}}}});

<A2uiChakraProvider system={mySystem} locale="en-GB" currency="GBP" chartColors={CHART_COLORS} icons={ICONS}
                    phone={PHONE} messages={MESSAGES}>
  ...
</A2uiChakraProvider>
```

| Prop | What it sets |
| --- | --- |
| `system` | Your own Chakra system. `createA2uiSystem(overrides)` is Chakra's `defaultConfig` plus your overrides. |
| `locale` | The locale numbers are formatted in, through `Intl.NumberFormat`, and a DateTimeInput's date is shown and typed in (`12/03/2026` in `en-US`, `03/12/2026` in `en-GB`). Default: the browser's. See [Formats](formats.md). |
| `timeZone` | The IANA time zone, such as `"America/New_York"`, whose wall clock shows and takes datetime instants (a catalog defined with `dateTime: "instant"`). Default: the browser's. A name `Intl` does not know throws a `RangeError`. See [Dates and times](formats.md#dates-and-times). |
| `currency` | The currency of every `currency` format. Default: `USD`. |
| `currencyDigits` | Minor-unit digits by currency code, overriding Intl's, for example `{HUF: 2}`. See [Money](formats.md#money). |
| `phone` | Phone entry: `northAmerican` (default true) reads ten digits as +1; `message` replaces the invalid-number text. |
| `messages` | Replacement texts for the built-in `email`, `url` and `amount` messages, and the words the `boolean` format shows: `yes` and `no` (default "Yes" and "No"), `noData`, what a chart with no rows says (default "No data yet"), and the searchable choosers' texts: `noMatches` (default "No matches"), `remove`, which starts a chip's remove button's name (default "Remove"), `inactive`, the mark after a chosen inactive option (default "(inactive)"), and `maxChoices`, what a MultiSelect at its `max` says (default "Up to {max}"). |
| `chartColors` | Series colors for the [charts](../components/charts.md), as Chakra color tokens. Default: blue, orange, green, red, purple, cyan, pink and teal, the same in every app. To lead with the app's own palette, put `colorPalette.solid` first, unless the palette is gray, whose solid is near-black. |
| `icons` | Your own drawings for the agent's icon names; see [Icons](#icons). |

!!! warning "Keep object props stable"
    Pass `icons`, `chartColors`, `currencyDigits`, `phone` and `messages` as module constants, or values from `useMemo`. Inline literals are new objects on every render and re-create the
    theme each time.

Light and dark mode are the app's concern: use Chakra's color mode, for example through next-themes, as the gallery
does. The components follow Chakra's semantic tokens.

## A2uiFormProvider

`A2uiFormProvider` gives a surface's inputs rules and errors from outside the surface: from a form library, or from a
contract your server shares. See [Forms & Validation](forms.md#form-rules-and-errors-from-the-app).

## Theming

Theming is Chakra theming. Components use only semantic tokens, the inherited `colorPalette` and theme context, so a
theme you pass through `system` reaches every component.

!!! danger "Keep Chakra's CSS reset (preflight) on"
    Chakra components set a border width and rely on the reset for `border-style`; without it every border
    disappears. `createA2uiSystem` keeps `preflight: true`; do not turn it off.

## Icons

The agent's icon vocabulary is the basic catalog's fixed list of Icon names (`home`, `search`, `star`, ...). It does
not change, so the agent never needs to know which library draws them. Your app swaps the drawing through `icons`: a
partial map from those names, plus `fallback` for unknown names, to any React component. Anything you do not supply
uses the built-in [Lucide](https://lucide.dev) set through `react-icons` (exported as `LUCIDE_ICONS`).

```tsx
import {LuStar} from 'react-icons/lu';

const ICONS = {star: LuStar, fallback: MyDotIcon};   // module constant: keep the reference stable

<A2uiChakraProvider icons={ICONS}>...</A2uiChakraProvider>
```

## Catalog settings

`defineChakraCatalog` takes the settings that decide what an agent may use:

| Setting | What it does |
| --- | --- |
| `id` | The catalog's id, which surfaces name. Required. |
| `excludeFamilies` | Families to leave out, to shrink the prompt: any of `'layout'`, `'text'`, `'inputs'`, `'overlays'`, `'navigation'`, `'status'`, `'data'`. |
| `excludeComponents` | Single components to leave out by name, with their guidance line and checks. |
| `extensions` | Collections that add components, such as [charts](../components/charts.md) or your own. |
| `instructions` | Extra instructions for the agent, added to the catalog's own. |
| `dateTime` | What a DateTimeInput's date and time is: `"local"` (default), a zone-less `"2026-12-03T09:30"`, or `"instant"`, a UTC instant such as `"2026-11-30T14:30:00.000Z"`. See [Dates and times](formats.md#dates-and-times). |

[Extending the Catalog](extending.md) covers `excludeFamilies`, `excludeComponents` and `extensions` in detail.
