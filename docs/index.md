---
hide:
  - navigation
  - toc
---

<div class="jw-hero" markdown>

# ![](assets/favicon.svg){ .chakra-hero__mark } a2ui-chakra

<p class="jw-hero__tagline">React and Chakra UI components for A2UI surfaces.</p>

A2UI v1.0 · Chakra UI v3 · React · TypeScript

<p class="jw-hero__actions">
  <a class="md-button md-button--primary" href="guides/getting-started/">Get started</a>
  <a class="md-button" href="gallery/">Try the live gallery</a>
  <a class="md-button" href="https://github.com/jwcarman/a2ui-chakra">View on GitHub</a>
</p>

</div>

A [Chakra UI](https://chakra-ui.com) renderer for [A2UI](https://a2ui.org) v1.0. An agent describes a screen as A2UI
messages; a2ui-chakra draws it with Chakra components in your React app.

It ships one **Chakra catalog** whose components follow one set of rules: the same prop names, tones, sizes, number
formats and data binding everywhere. It also renders the stock A2UI **basic catalog**, through adapters onto the same
Chakra components, so an agent that speaks the basic catalog works unchanged.

<div class="grid cards" markdown>

- **[Getting Started](guides/getting-started.md)**

    Install the packages, define the catalog once for the browser and the agent server, and render a surface.

- **[Components](components/layout.md)**

    Every component in every family, with its properties and a link to a live example.

- **[Forms & Validation](guides/forms.md)**

    Field rules and errors from your app, submitting a Form, and closing a Dialog when it worked.

- **[Live gallery](https://jwcarman.github.io/a2ui-chakra/gallery/)**

    Every component's samples, rendered live, in light and dark, with the JSON beside them.

</div>

## Packages

| Package | What it is |
| --- | --- |
| [`@jwcarman/a2ui-chakra`](https://www.npmjs.com/package/@jwcarman/a2ui-chakra) | The Chakra catalog (layout, text, inputs, overlays, navigation, status and data families), `A2uiChakraProvider`, `A2uiFormProvider`, `createA2uiSystem`, `defineChakraCatalog`, `createChakraCatalog`, `createBasicCatalog` |
| [`@jwcarman/a2ui-chakra-charts`](https://www.npmjs.com/package/@jwcarman/a2ui-chakra-charts) | The [charts](components/charts.md) extension: BarChart, DonutChart, LineChart, AreaChart, BarList, BarSegment, ScatterChart, RadarChart, Sparkline (the only part that needs Recharts) |

Entry points:

- `@jwcarman/a2ui-chakra` and `@jwcarman/a2ui-chakra-charts`: the React side, for the browser.
- `@jwcarman/a2ui-chakra/catalog` and `@jwcarman/a2ui-chakra-charts/catalog`: React-free, for agent servers. The Zod
  component APIs, the agent instructions and the surface checks.
- `@jwcarman/a2ui-chakra/testing`: render helpers and `checkRules` for tests. It needs the optional peers
  `@testing-library/react` and `@a2ui/markdown-it`.

The collection packages `@jwcarman/a2ui-chakra-data`, `-status`, `-content`, `-forms` and `-navigation` are retired:
their components are in the Chakra catalog.

## For coding agents

This site publishes [`llms.txt`](https://jwcarman.github.io/a2ui-chakra/llms.txt) (an index of every page) and [`llms-full.txt`](https://jwcarman.github.io/a2ui-chakra/llms-full.txt) (every page in
one file), and a Markdown copy beside each page.
