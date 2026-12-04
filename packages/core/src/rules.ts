import {z} from 'zod';
// The rule-checking helpers are internal: they come from the rules module, not the public `./catalog` entry.
import {FORMAT, ORIENTATION, SIZE, TONE, isInputApi, isListOf, isSharedEnum, isSharedWeight, unwrapSchema} from './catalog/chakra/rules';
import type {ComponentApi} from './catalog/index';

const SHARED_ENUMS: Record<string, z.ZodTypeAny> = {tone: TONE, size: SIZE, gap: SIZE, format: FORMAT, orientation: ORIENTATION};
const LIST_PROPS = ['items', 'options', 'data'];
const BANNED = ['detail', 'helperText', 'legend', 'caption', 'cite', 'src', 'rows', 'steps', 'tabs', 'content', 'unit', 'suffix', 'checks', 'accessibility'];
const TEXT_COMPONENTS = new Set(['Text', 'Heading', 'Badge', 'Link', 'Blockquote']);
const INPUT_PROPS = ['label', 'value', '@checks', '@accessibility', 'action'];
const ANALYTICS = /sql|@result|revenue|spend|analytics|query/i;

const describedAs = (schema: z.ZodTypeAny): string | undefined => schema.description ?? unwrapSchema(schema).description;

/**
 * Checks component APIs against the Chakra catalog rules; returns one message per broken rule (empty when all
 * hold). `charts: true` also requires a chart that takes `data` to name its fields.
 */
export function checkRules(apis: ComponentApi[], opts: {charts?: boolean} = {}): string[] {
  return apis.flatMap(api => checkApi(api, opts.charts === true));
}

function checkApi(api: ComponentApi, charts: boolean): string[] {
  const {name} = api;
  const problems: string[] = [];
  if (!(api.schema instanceof z.ZodObject)) return [`${name}: the schema is not an object`];
  const shape = api.schema.shape as Record<string, z.ZodTypeAny>;
  const props = Object.keys(shape);

  // An input holds a value: built with defineInput, or by hand with a value plus checks or accessibility. A Button with
  // @checks (a submit that waits for valid fields) has no value and is not an input.
  if (isInputApi(api) || (props.includes('value') && (props.includes('@checks') || props.includes('@accessibility')))) {
    for (const key of INPUT_PROPS) {
      if (!props.includes(key)) problems.push(`${name}: an input needs "${key}"`);
    }
    if (shape.label?.isOptional()) problems.push(`${name}: the input's "label" must be required`);
  }

  if (!shape.weight) problems.push(`${name}: the component needs the shared "weight"`);
  else if (!isSharedWeight(shape.weight)) problems.push(`${name}: "weight" is not the shared weight`);
  // Agents may call a component positionally, in prop order: weight goes last (as in the basic catalog) so it is never filled first.
  else if (props.at(-1) !== 'weight') problems.push(`${name}: "weight" must be the last prop`);

  // Agents may call a component positionally, in prop order: a required prop after an optional one gets the wrong argument.
  // `weight` has its own rule (last), so it is left out here.
  const ordered = props.filter(p => p !== 'weight');
  const firstOptional = ordered.find(p => shape[p]!.isOptional());
  if (firstOptional !== undefined) {
    for (const prop of ordered.slice(ordered.indexOf(firstOptional) + 1)) {
      if (!shape[prop]!.isOptional()) problems.push(`${name}: required "${prop}" follows optional "${firstOptional}"; required props come first`);
    }
  }

  for (const [prop, schema] of Object.entries(shape)) {
    const shared = SHARED_ENUMS[prop];
    if (shared && !isSharedEnum(schema, shared)) problems.push(`${name}: "${prop}" is not the shared ${prop === 'gap' ? 'size' : prop} enum`);
    if (BANNED.includes(prop) || (prop === 'text' && !TEXT_COMPONENTS.has(name))) problems.push(`${name}: "${prop}" is a banned prop name`);
    if (LIST_PROPS.includes(prop) && !isListOf(schema)) problems.push(`${name}: "${prop}" must be built with listOf`);
    const text = describedAs(schema);
    if (!text) problems.push(`${name}: "${prop}" has no describe text`);
    else if (ANALYTICS.test(text)) problems.push(`${name}: "${prop}" describe text uses analytics or SQL wording`);
  }

  if (charts && props.includes('data')) {
    if (!props.includes('x')) problems.push(`${name}: a chart that takes data must name "x"`);
    if (!props.includes('y') && !props.includes('series')) problems.push(`${name}: a chart that takes data must name "y" or "series"`);
  }

  const own = api.schema.description;
  if (!own) problems.push(`${name}: the component has no describe text`);
  else if (ANALYTICS.test(own)) problems.push(`${name}: the component's describe text uses analytics or SQL wording`);
  return problems;
}
