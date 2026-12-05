import {z} from 'zod';
// The rule-checking helpers are internal: they come from the rules module, not the public `./catalog` entry.
import {
  CHART_FORMAT,
  FORMAT,
  ORIENTATION,
  SIZE,
  STAT_FORMAT,
  TONE,
  VALUE_FORMAT,
  isChildItems,
  isConditionalOf,
  isInputApi,
  isListOf,
  isSharedEnum,
  isSharedVisible,
  isSharedWeight,
  isZod,
  unwrapSchema,
} from './catalog/chakra/rules';
import type {ComponentApi} from './catalog/index';

// The shared enums a prop of that name may be: a format prop is one of the format enums, each other prop its one enum.
const FORMATS = [FORMAT, STAT_FORMAT, CHART_FORMAT, VALUE_FORMAT];
const SHARED_ENUMS: Record<string, {name: string; enums: z.ZodTypeAny[]}> = {
  size: {name: 'size', enums: [SIZE]},
  gap: {name: 'size', enums: [SIZE]},
  format: {name: 'format', enums: FORMATS},
  xFormat: {name: 'format', enums: FORMATS},
  orientation: {name: 'orientation', enums: [ORIENTATION]},
};
const LIST_PROPS = new Set(['items', 'options', 'data']);
const BANNED = new Set([
  'detail',
  'helperText',
  'legend',
  'caption',
  'cite',
  'src',
  'rows',
  'steps',
  'tabs',
  'content',
  'unit',
  'suffix',
  'checks',
  'accessibility',
]);
const TEXT_COMPONENTS = new Set(['Text', 'Heading', 'Badge', 'Link', 'Blockquote']);
const INPUT_PROPS = ['label', 'value', '@checks', '@accessibility', 'action'];
const ANALYTICS = /sql|@result|revenue|spend|analytics|query/i;

const describedAs = (schema: z.ZodTypeAny): string | undefined =>
  schema.description ?? unwrapSchema(schema).description;

/**
 * Checks component APIs against the Chakra catalog rules; returns one message per broken rule (empty when all
 * hold). `charts: true` also requires a chart that takes `data` to name its fields.
 */
export function checkRules(apis: ComponentApi[], opts: {charts?: boolean} = {}): string[] {
  return apis.flatMap(api => checkApi(api, opts.charts === true));
}

function checkApi(api: ComponentApi, charts: boolean): string[] {
  const {name} = api;
  if (!isZod(api.schema, 'ZodObject')) return [`${name}: the schema is not an object`];
  const shape = api.schema.shape as Record<string, z.ZodTypeAny>;
  const props = Object.keys(shape);
  return [
    ...inputProblems(api, shape, props),
    ...weightProblems(name, shape, props),
    ...visibleProblems(name, shape, props),
    ...orderProblems(name, shape, props),
    ...Object.entries(shape).flatMap(([prop, schema]) => propProblems(name, prop, schema)),
    ...(charts ? chartProblems(name, props) : []),
    ...describeProblems(`${name}: the component`, `${name}: the component's`, api.schema.description),
  ];
}

/**
 * An input holds a value: built with defineInput, or by hand with a value plus checks or accessibility. A Button with
 * @checks (a submit that waits for valid fields) has no value and is not an input.
 */
function inputProblems(api: ComponentApi, shape: Record<string, z.ZodTypeAny>, props: string[]): string[] {
  const isInput =
    isInputApi(api) || (props.includes('value') && (props.includes('@checks') || props.includes('@accessibility')));
  if (!isInput) return [];
  const problems = INPUT_PROPS.filter(key => !props.includes(key)).map(key => `${api.name}: an input needs "${key}"`);
  if (shape.label?.isOptional()) problems.push(`${api.name}: the input's "label" must be required`);
  return problems;
}

/** Agents may call a component positionally, in prop order: weight goes last (as in the basic catalog) so it is never filled first. */
function weightProblems(name: string, shape: Record<string, z.ZodTypeAny>, props: string[]): string[] {
  if (!shape.weight) return [`${name}: the component needs the shared "weight"`];
  if (!isSharedWeight(shape.weight)) return [`${name}: "weight" is not the shared weight`];
  if (props.at(-1) !== 'weight') return [`${name}: "weight" must be the last prop`];
  return [];
}

/** Every component can be hidden through the shared `visible`, which sits just before `weight` (COMMON spreads both). */
function visibleProblems(name: string, shape: Record<string, z.ZodTypeAny>, props: string[]): string[] {
  if (!shape.visible) return [`${name}: the component needs the shared "visible"`];
  if (!isSharedVisible(shape.visible)) return [`${name}: "visible" is not the shared visible`];
  if (props.at(-2) !== 'visible') return [`${name}: "visible" must come just before "weight"`];
  return [];
}

/**
 * Agents may call a component positionally, in prop order: a required prop after an optional one gets the wrong argument.
 * `visible` and `weight` have their own rule (last two), so they are left out here.
 */
function orderProblems(name: string, shape: Record<string, z.ZodTypeAny>, props: string[]): string[] {
  const ordered = props.filter(p => p !== 'weight' && p !== 'visible');
  const first = ordered.findIndex(p => shape[p]!.isOptional());
  if (first < 0) return [];
  return ordered
    .slice(first + 1)
    .filter(prop => !shape[prop]!.isOptional())
    .map(prop => `${name}: required "${prop}" follows optional "${ordered[first]}"; required props come first`);
}

/** The object each entry of a list prop is, when it is one: the array of `listOf(...)` or `childItems(...)`. */
function itemObject(schema: z.ZodTypeAny): z.ZodObject<z.ZodRawShape> | undefined {
  const inner = unwrapSchema(schema);
  const array = isZod(inner, 'ZodUnion') ? (inner.options as z.ZodTypeAny[])[0] : inner;
  const element = isZod(array, 'ZodArray') ? unwrapSchema(array.element as z.ZodTypeAny) : undefined;
  return isZod(element, 'ZodObject') ? element : undefined;
}

/** One prop: the shared enums, banned names, lists built with listOf, and its describe text. */
function propProblems(name: string, prop: string, schema: z.ZodTypeAny): string[] {
  const problems: string[] = [];
  const shared = SHARED_ENUMS[prop];
  if (prop === 'tone' && !isConditionalOf(schema, TONE))
    problems.push(`${name}: "tone" is not the shared conditional tone`);
  if (shared && !shared.enums.some(e => isSharedEnum(schema, e)))
    problems.push(`${name}: "${prop}" is not the shared ${shared.name} enum`);
  if (BANNED.has(prop) || (prop === 'text' && !TEXT_COMPONENTS.has(name)))
    problems.push(`${name}: "${prop}" is a banned prop name`);
  const item = itemObject(schema);
  if (item) problems.push(...orderProblems(`${name} ${prop}`, item.shape, Object.keys(item.shape)));
  if (LIST_PROPS.has(prop) && !isListOf(schema) && !isChildItems(schema))
    problems.push(`${name}: "${prop}" must be built with listOf (or childItems, for items that name child components)`);
  return [...problems, ...describeProblems(`${name}: "${prop}"`, `${name}: "${prop}"`, describedAs(schema))];
}

/** A chart that takes data names the fields it reads. */
function chartProblems(name: string, props: string[]): string[] {
  if (!props.includes('data')) return [];
  const problems: string[] = [];
  if (!props.includes('x')) problems.push(`${name}: a chart that takes data must name "x"`);
  if (!props.includes('y') && !props.includes('series'))
    problems.push(`${name}: a chart that takes data must name "y" or "series"`);
  return problems;
}

/** Describe text is required, and must not use analytics or SQL wording. */
function describeProblems(subject: string, owner: string, text: string | undefined): string[] {
  if (!text) return [`${subject} has no describe text`];
  if (ANALYTICS.test(text)) return [`${owner} describe text uses analytics or SQL wording`];
  return [];
}
