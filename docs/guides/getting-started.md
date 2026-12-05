# Getting Started

## Install

```sh
npm install @jwcarman/a2ui-chakra @a2ui/react @a2ui/web_core @chakra-ui/react @emotion/react react-icons
```

Add `@jwcarman/a2ui-chakra-charts @chakra-ui/charts recharts` for [charts](../components/charts.md). zod 3 comes with
the package, so an app on zod 4 needs nothing extra.

## Define the catalog once

An A2UI surface draws from exactly one catalog, named by an id. Your app names it; the browser and the agent server
build it from the same definition, so they cannot drift. Keep the definition in a React-free module both can import:

```ts
// catalog.ts: shared by the browser and the agent server (React-free)
import {defineChakraCatalog} from '@jwcarman/a2ui-chakra/catalog';

export const catalogDef = defineChakraCatalog({id: 'https://myapp.example/catalog/v1'});
```

`defineChakraCatalog` includes every family by default. [Extending the Catalog](extending.md) covers leaving families or
single components out, and adding your own.

## Render surfaces in the browser

```tsx
import {MessageProcessor} from '@a2ui/web_core/v1_0';
import {A2uiSurface} from '@a2ui/react';
import type {ReactCatalogComponent} from '@a2ui/react';
import {A2uiChakraProvider, createChakraCatalog} from '@jwcarman/a2ui-chakra';
import {catalogDef} from './catalog';

const onAction = (action: unknown) => { /* send the user's action back to the agent */ };
const processor = new MessageProcessor<ReactCatalogComponent>([createChakraCatalog(catalogDef)], onAction);

<A2uiChakraProvider accent="teal">
  {Array.from(processor.model.surfacesMap.values()).map(surface => (
    <A2uiSurface key={surface.id} surface={surface} />
  ))}
</A2uiChakraProvider>
```

Feed agent messages to `processor.processMessages(...)`; each surface it creates appears in
`processor.model.surfacesMap`. Mount `A2uiChakraProvider` once, above every surface ([Providers &
Settings](providers.md) lists what it takes).

Text is Markdown, rendered by an app-supplied renderer exactly as with the stock catalog: wrap the surface in
`MarkdownContext.Provider` from `@a2ui/react`, for example with `renderMarkdown` from `@a2ui/markdown-it`.

To render surfaces written for the stock basic catalog as well, register it beside the Chakra catalog (see [the basic
catalog](extending.md#the-basic-catalog)):

```ts
new MessageProcessor<ReactCatalogComponent>([createChakraCatalog(catalogDef), createBasicCatalog()], onAction);
```

## Showing a component only when the data says so

Every component takes `visible`. `false` leaves it, and everything inside it, off the screen; a weighted Row or Column
child leaves no space behind. Bind it to a path (`{"@path": "/order/canCancel"}`) or a function such as `not` and it
follows the data. A bound path that holds nothing hides it, so a button never flashes up before its data arrives.

Hiding is only presentation: a hidden input keeps its value in the data model, and checks that read that value still
apply. Chakra's own `hideFrom`/`hideBelow` hide by screen size, which is the app's choice, not the agent's, so they are
not part of the catalog.

## A tone that follows the data

A component's `tone` is a word (`"error"`), or a list of `{"if", "then"}` rules. The first rule whose `if` is true gives
the tone, and a last rule without `if` is the otherwise. `if` reads like `visible`: a path or a function such as `not`,
and a path that holds nothing is false. A Stat's `trend` takes the same form.

```json
{"id": "overdue", "component": "Stat", "label": "Overdue", "value": {"@path": "/overdue/count"},
 "tone": [{"if": {"@path": "/overdue/any"}, "then": "error"},
          {"if": {"@path": "/dueSoon/any"}, "then": "warning"},
          {"then": "success"}]}
```

The figure goes red while anything is overdue and turns green when the data changes. A rule is a plain true or false:
A2UI's basic functions are `and`, `or` and `not`, with no comparisons, so the server supplies each condition as a
boolean. On screen a number also works, but the data-model schema types every `if` path as a boolean, so supply a
boolean. A word keeps working exactly as before.

## Give the agent the catalog

The agent server imports only `./catalog` entry points, never React. `@a2ui/agent` is the A2UI agent SDK:

```ts
import {A2uiGenerator, CatalogConfig} from '@a2ui/agent';
import {catalogDef} from './catalog';

new A2uiGenerator([new CatalogConfig(catalogDef.catalog)]);
catalogDef.validate(components, dataModel);   // returns problem strings
```

The definition carries:

- the agent instructions: one conventions paragraph, then one per family and extension;
- a combined `validate`, which checks what a schema cannot, such as the fields tables and charts name and a Form's
  submit id;
- the derived `catalog`.

It keeps the basic catalog's functions (formatting, `required` and the other checks), not its components.

## Next

- Browse the [components](../components/layout.md), or the [live gallery](https://jwcarman.github.io/a2ui-chakra/gallery/).
- Collect input with [forms](forms.md).
