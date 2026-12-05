# Extending the Catalog

## Choosing what the agent sees

`defineChakraCatalog` includes every family unless you leave some out. Fewer components make a shorter prompt.

```ts
defineChakraCatalog({
  id: 'https://myapp.example/catalog/v1',
  excludeFamilies: ['navigation'],     // a whole family
  excludeComponents: ['DataTable'],    // single components, with their guidance line and checks
});
```

- Naming a component that no family defines throws.
- A family whose every component is excluded is left out, as if the family were.
- Leaving a component out frees its name, so an extension can bring its own component of that name.

## Adding components

An app adds its own components as an extension, in two halves that match by name:

- A `Collection`, `{name, apis, instructions?, validate?}`, passed to `defineChakraCatalog({extensions})`. Its `apis`
  are Zod schemas with model-facing `.describe()` text. It is React-free, so the agent server can import it.
- A `CollectionUi`, `{name, implementations}`, passed to `createChakraCatalog`.

The schemas use zod 3's API, as A2UI does. The package brings its own zod 3, so an app on zod 4 installs it as it is and
builds its extension schemas with `zod/v3` (or a zod 3 alias); schemas from any zod 3 copy work together.

```ts
// catalog.ts
export const catalogDef = defineChakraCatalog({id: 'https://myapp.example/catalog/v1', extensions: [myCollection]});

// browser
const catalog = createChakraCatalog(catalogDef, [myCollectionUi]);
```

- `createChakraCatalog` pairs each extension component with its implementation, and throws if one is missing.
- `defineChakraCatalog` throws, naming both, if two families or extensions define the same component.
- An extension may not take the name of an included family.

The [charts package](../components/charts.md) is the worked example.

## Following the catalog's rules

An extension component reads like the catalog's own when its schema follows the same rules. From
`@jwcarman/a2ui-chakra/catalog`:

- `TONE`, `SIZE`, `FORMAT`, `ORIENTATION`: the shared enums. Use them as they are (`TONE.optional().describe(...)`);
  a fresh `z.enum` with the same values fails the rules check.
- `conditional(TONE)`: a component-level `tone`, a literal or a list of `{"if", "then"}` rules; the rules check
  reports a plain `TONE` there. Read it in the view with `resolveChoice`, from `@jwcarman/a2ui-chakra`.
- `listOf(item)`: every `items`, `options` or `data` prop, a literal array or a `{"@path"}` binding.
- `COMMON`: spread it last into every schema's shape, for the shared `visible` and `weight`. `createChakraCatalog`
  applies `visible` around every implementation, so a component's own view never reads it.
- `defineInput(name, value, extra, describe)` and `defineContainer(name, extra, describe)`: an input or a container
  with the shared props, in the catalog's order.

Prop order is API, because an agent may call a component positionally: required props first, optional props after,
`weight` last. Run `checkRules(apis)` from `@jwcarman/a2ui-chakra/testing` (`checkRules(apis, {charts: true})` for charts)
in a test; it returns one message per broken rule.

## Writing the view

Build each implementation with `createComponentImplementation` from `@a2ui/react`. `createChakraCatalog` wraps its node
view, and throws for one without. A view reads its own component through hooks:

| Hook | What it gives |
| --- | --- |
| `useComponentNode()` | The component's node: its `componentId`, its data scope (`dataPath`) and its resolved props. |
| `useBoundPath(prop?)` | The absolute data-model path `prop` (`value` by default) is bound to, or undefined. |
| `useSendItemAction()` | Sends the action of an entry in a list prop (a menu item, a row action), resolved at the component's row and sent with its id. |
| `useHostedField()` | What an `A2uiFormProvider` says about the input: its path, rules, current error and `clear`. |
| `useFormatter()` | The provider's number formatter (see [Formats](formats.md)). |
| `useA2uiTheme()` | The provider's settings, such as `chartColors`. |

The helpers the charts package uses are there for any extension: `toText`, `keyed`, `readList`, `paletteFor` and
`axisLabel`.

## Inputs that behave like the catalog's

An extension input looks and behaves like the catalog's own when it is built from the same parts:

- `defineInput(name, value, extra, describe)` gives it the shared input props.
- `InputShell` lays it out (label, control, description) and shows the first failing `@checks` message in place of the
  description.
    - Put a Chakra control (`Input`, `NumberInput.Root`, ...) inside it. The control reads the field `InputShell` sets
      up, which is how the label, the invalid state and the disabled state reach it.
    - Pass the ref it hands its children (the `accessibilityRef`) to the control.
    - An `A2uiFormProvider`'s rules and errors reach it with nothing passed on: `createChakraCatalog` gives every
      implementation its node, and the shell finds the field by it.
- `useInputValue(props)` returns the bound `value`, and a `write(next)` that sets it and then sends the input's `action`.
- `useDisabled(props.disabled)` is true when the input is disabled or sits in a disabled `Fieldset`.

## The basic catalog

`createBasicCatalog()` renders the stock A2UI basic catalog under its own id (`BASIC_CATALOG_ID`): its 18 components,
instructions and functions, so an agent that speaks the basic catalog works unchanged.

Each basic component is an adapter onto a Chakra catalog component, so both catalogs look and behave the same. For example:

- Button renders the Chakra Button with its child inside: `primary` is solid, `borderless` ghost, the default outline.
- ChoicePicker is a RadioGroup or a CheckboxGroup (chips are CheckboxGroup's chips).
- A horizontal List is a Row that scrolls.
- Modal is a Dialog without a title.
- `TextField` with `variant: "number"` is a NumberInput and writes numbers.

Register it beside a Chakra catalog to render surfaces written for either:

```ts
new MessageProcessor<ReactCatalogComponent>([createChakraCatalog(catalogDef), createBasicCatalog()], onAction);
```

The basic catalog's samples are in the [gallery](https://jwcarman.github.io/a2ui-chakra/gallery/) too, under Basic.
