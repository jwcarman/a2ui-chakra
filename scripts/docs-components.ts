import {z} from 'zod';
import {
  ALL_FAMILIES,
  FAMILIES,
  isSharedVisible,
  isSharedWeight,
  unwrapSchema,
} from '../packages/core/src/catalog/chakra';
import type {Family} from '../packages/core/src/catalog/chakra';
import {charts} from '../packages/charts/src/catalog';

// Renders docs/components/<family>.md from the catalog itself: each component's description, the line an agent reads
// about when to use it, and a row per property from its Zod `.describe()` text. docs-pages.test.ts compares the
// committed pages with this output, so a catalog change that isn't in the docs fails the tests; `npx vitest run
// scripts/docs-pages.test.ts -u` rewrites the pages.

type Api = {name: string; schema: z.ZodTypeAny};

export type ComponentPage = {
  file: string;
  title: string;
  intro: string;
  apis: Api[];
  guidance: Record<string, string>;
  preface?: string;
};

const CHARTS_SETUP = [
  '## Setup',
  '',
  '```sh',
  'npm install @jwcarman/a2ui-chakra-charts @jwcarman/a2ui-chakra @chakra-ui/charts recharts',
  '```',
  '',
  '```ts',
  '// catalog.ts (shared with the agent server)',
  "import {defineChakraCatalog} from '@jwcarman/a2ui-chakra/catalog';",
  "import {charts} from '@jwcarman/a2ui-chakra-charts/catalog';",
  "export const myCatalog = defineChakraCatalog({id: 'https://myapp.example/catalog/v1', extensions: [charts]});",
  '',
  '// browser',
  "import {createChakraCatalog} from '@jwcarman/a2ui-chakra';",
  "import {chartsUi} from '@jwcarman/a2ui-chakra-charts';",
  'const catalog = createChakraCatalog(myCatalog, [chartsUi]);',
  '```',
  '',
  '- `@jwcarman/a2ui-chakra-charts`: `chartsUi`, the `Chakra*` chart implementations and `ChartFrame`.',
  '- `@jwcarman/a2ui-chakra-charts/catalog` (React-free): the `charts` extension with the Zod APIs, the model instructions and a validator for the fields each chart names.',
  '',
  "Every chart has the same Chart/Table toggle; the table uses the chart's own fields and `format`. Series colors come from the provider's `chartColors` (see [Providers & Settings](../guides/providers.md)); keep that a stable reference.",
].join('\n');

/** What each family page says before its components: written for people, where FAMILIES[f].intro is written for an agent. */
const INTROS: Record<Family | 'charts', {title: string; intro: string}> = {
  layout: {
    title: 'Layout',
    intro:
      'Components that arrange other components: rows, columns, grids, cards, and sections the user switches between or expands.',
  },
  text: {
    title: 'Text',
    intro:
      'Components that show content: headings and paragraphs, links and quotes, code, pictures, icons, media players and labelled facts.',
  },
  inputs: {
    title: 'Inputs',
    intro:
      'Components the user fills in or presses. Every input writes its value to the data model at the path its `value` binds, and a Form gathers fields with the Buttons that submit them. See [Forms & Validation](../guides/forms.md) for rules and errors.',
  },
  overlays: {
    title: 'Overlays',
    intro:
      'Windows that open over the page when their trigger is pressed. Both take a bindable `open`, so the app can close one when its action worked (see [Forms & Validation](../guides/forms.md#submitting-and-closing-a-dialog-when-it-worked)).',
  },
  navigation: {
    title: 'Navigation',
    intro: 'Components that move the user between pages: where they are, and the next page of a long list.',
  },
  status: {
    title: 'Status',
    intro:
      'Components that say where things stand: a state label, a message, progress, the steps of a process, what happened when, and what to do when there is nothing to show.',
  },
  data: {
    title: 'Data',
    intro:
      'Components that show figures and records: headline numbers, and rows of records as a formatted table. Number columns use the shared [formats](../guides/formats.md).',
  },
  charts: {
    title: 'Charts',
    intro:
      'The charts come in a separate package, `@jwcarman/a2ui-chakra-charts`, built on Chakra UI Charts and Recharts. Install it and add its collection to the catalog as shown below. Every chart names the fields of its rows (`x`, plus `y` or `series`), so no chart needs rows with fixed field names.',
  },
};

/** Every component page, in the order the site's navigation lists them. */
export const COMPONENT_PAGES: ComponentPage[] = [
  ...ALL_FAMILIES.map(f => ({file: f, ...INTROS[f], apis: FAMILIES[f].apis as Api[], guidance: FAMILIES[f].guidance})),
  {file: 'charts', ...INTROS.charts, apis: charts.apis as Api[], guidance: {}, preface: CHARTS_SETUP},
];

/** Enums longer than this are summarised ("one of 40 values") rather than listed. */
const MAX_LISTED = 8;

/** True for A2UI's data binding ({"path": ...}) and function call schemas, which make a property bindable. */
function isBindable(schema: z.ZodTypeAny): boolean {
  let inner = unwrapSchema(schema);
  while (inner instanceof z.ZodEffects) inner = unwrapSchema(inner.innerType() as z.ZodTypeAny);
  return inner instanceof z.ZodIntersection || (inner instanceof z.ZodObject && 'path' in inner.shape);
}

/** A short type for a property: its enum values or its kind, marked "(bindable)" when it can also be bound to the data model. */
export function typeLabel(schema: z.ZodTypeAny): string {
  const inner = unwrapSchema(schema);
  if (inner instanceof z.ZodEffects) return typeLabel(inner.innerType() as z.ZodTypeAny);
  if (inner instanceof z.ZodEnum) {
    const values = inner.options as string[];
    return values.length > MAX_LISTED ? `one of ${values.length} names` : values.map(v => `"${v}"`).join(', ');
  }
  if (inner instanceof z.ZodLiteral) return JSON.stringify(inner.value);
  if (inner instanceof z.ZodString) return 'string';
  if (inner instanceof z.ZodNumber) return 'number';
  if (inner instanceof z.ZodBoolean) return 'boolean';
  if (inner instanceof z.ZodArray) return `${typeLabel(inner.element as z.ZodTypeAny)}[]`;
  if (inner instanceof z.ZodObject || inner instanceof z.ZodRecord) return 'object';
  if (inner instanceof z.ZodLazy) return typeLabel(inner.schema as z.ZodTypeAny);
  if (inner instanceof z.ZodUnion || inner instanceof z.ZodDiscriminatedUnion) {
    const options = inner.options as z.ZodTypeAny[];
    const plain = [...new Set(options.filter(o => !isBindable(o)).map(typeLabel))].join(' or ');
    return options.some(isBindable) ? `${plain} (bindable)` : plain;
  }
  return 'any';
}

/** A property's description, without the "REF:#/$defs/Name|" prefix A2UI's shared schemas carry for its JSON Schema export. */
const describe = (schema: z.ZodTypeAny): string => (schema.description ?? '').replace(/^REF:[^|]*\|?/, '');

/** The object schema at the root of a component's schema, past any `.describe()`, `.refine()` or `.optional()`. */
function shapeOf(schema: z.ZodTypeAny): z.ZodObject<z.ZodRawShape> {
  let current = unwrapSchema(schema);
  while (current instanceof z.ZodEffects) current = unwrapSchema(current.innerType() as z.ZodTypeAny);
  if (!(current instanceof z.ZodObject)) throw new Error('A component schema must be an object');
  return current as z.ZodObject<z.ZodRawShape>;
}

const cell = (text: string): string => text.replaceAll('|', '\\|').replaceAll('\n', ' ');

function section(api: Api, guidance: string | undefined): string {
  const shape = shapeOf(api.schema).shape;
  const rows = Object.entries(shape)
    .filter(([, s]) => !isSharedVisible(s) && !isSharedWeight(s))
    .map(
      ([name, s]) => `| \`${name}\`${s.isOptional() ? '' : ' (required)'} | ${typeLabel(s)} | ${cell(describe(s))} |`,
    );
  const lines = [`## ${api.name}`, '', api.schema.description ?? shapeOf(api.schema).description ?? ''];
  if (guidance) lines.push('', `**When to use it:** ${guidance}`);
  lines.push(
    '',
    '| Property | Type | Description |',
    '| --- | --- | --- |',
    ...rows,
    '',
    `[Live example](../../gallery/#/${api.name}){ .md-button }`,
  );
  return lines.join('\n');
}

const SHARED = [
  '!!! note "On every component"',
  '    Every component also takes `visible` and `weight`:',
  '',
  '    - `visible` (boolean or binding): false leaves the component off the screen, with everything inside it. Bind it to show the component only while the data says so; see [Getting Started](../guides/getting-started.md#showing-a-component-only-when-the-data-says-so).',
  '    - `weight` (number): inside a Row or Column, a child with a weight grows by that factor.',
].join('\n');

export function renderComponentPage(page: ComponentPage): string {
  const parts = [`# ${page.title}`, page.intro];
  if (page.preface) parts.push(page.preface);
  parts.push(SHARED, ...page.apis.map(a => section(a, page.guidance[a.name])));
  return `<!-- Generated from the catalog by scripts/docs-components.ts; edit the catalog or that script, not this page. -->\n\n${parts.join('\n\n')}\n`;
}
