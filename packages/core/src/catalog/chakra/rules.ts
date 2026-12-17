import {z} from 'zod';
import {specDef} from '@a2ui/web_core/v1_0';
import {C} from './common';
import type {ComponentApi} from '../define';

/** The zod classes the catalog looks inside, by the name every zod 3 copy gives them. */
type ZodKinds = {
  ZodObject: z.ZodObject<z.ZodRawShape>;
  ZodUnion: z.ZodUnion<[z.ZodTypeAny, ...z.ZodTypeAny[]]>;
  ZodArray: z.ZodArray<z.ZodTypeAny>;
  ZodEnum: z.ZodEnum<[string, ...string[]]>;
  ZodNumber: z.ZodNumber;
  ZodOptional: z.ZodOptional<z.ZodTypeAny>;
  ZodNullable: z.ZodNullable<z.ZodTypeAny>;
  ZodDefault: z.ZodDefault<z.ZodTypeAny>;
};

/**
 * True when `schema` is a zod schema of `kind`, whichever copy of zod 3 built it. An app on zod 4 has one copy under
 * @a2ui/web_core, one under this package and its own for extensions, so `instanceof` would refuse the others' schemas;
 * the type name on the definition is the same in every copy.
 */
export function isZod<K extends keyof ZodKinds>(schema: unknown, kind: K): schema is ZodKinds[K] {
  const def = schema != null && typeof schema === 'object' ? (schema as {_def?: unknown})._def : undefined;
  return def != null && typeof def === 'object' && (def as {typeName?: unknown}).typeName === kind;
}

// The rules every Chakra catalog component follows, written once as code. Only Zod schemas live here (no React).

const MARKER = 'a2uiShared';

/** The shared mark on a schema's definition, or undefined when it has none. */
function markOf(schema: z.ZodTypeAny): string | undefined {
  const mark = (schema._def as Record<string, unknown>)[MARKER];
  return typeof mark === 'string' ? mark : undefined;
}

// Marks a shared enum on its own definition. zod's `.describe()` and `.optional()` clone the definition by spreading it, so
// a wrapped copy keeps the mark, while `z.enum(TONE.options)` (which shares the values array) builds a fresh, unmarked one.
function shared<T extends z.ZodTypeAny>(name: string, schema: T): T {
  Object.defineProperty(schema._def, MARKER, {value: name, enumerable: true});
  return schema;
}

/** How a component is coloured: Chakra's status words. */
export const TONE = shared('tone', z.enum(['neutral', 'info', 'success', 'warning', 'error']));
export type Tone = z.infer<typeof TONE>;

/** Which way a Stat's change points. */
export const TREND = shared('trend', z.enum(['up', 'down', 'flat']));

/** The one size scale; `gap` uses it too. */
export const SIZE = shared('size', z.enum(['sm', 'md', 'lg']));
export type Size = z.infer<typeof SIZE>;

/** How a number is shown, the same set wherever a number is shown. `percent` reads a fraction (0.25 is 25%). */
export const FORMAT = shared('format', z.enum(['integer', 'decimal', 'currency', 'percent', 'compact']));
export type Format = z.infer<typeof FORMAT>;

/** How a Stat's value is shown: the number formats, and `money`, an amount in its own currency. */
export const STAT_FORMAT = shared('statFormat', z.enum([...FORMAT.options, 'money']));

/** How a chart's values are shown: the number formats, and `money`. */
export const CHART_FORMAT = shared('chartFormat', z.enum([...FORMAT.options, 'money']));

/**
 * How a value in a table column or a list of facts is shown: the number formats, `money`, `phone`, `email` and `url`
 * (links), `date`, `dateTime` and `time`, `badge` (a tone-coloured label), `list` (an array joined with commas) and `boolean`.
 */
export const VALUE_FORMAT = shared(
  'valueFormat',
  z.enum([...FORMAT.options, 'money', 'phone', 'email', 'url', 'date', 'dateTime', 'time', 'badge', 'list', 'boolean']),
);

/**
 * The props a table column and a fact share to say how their value is looked up and what an empty one shows. All are fixed
 * text, not bindable. `tones` is a lookup by the value itself, not the if/then rules `conditional()` takes, so a cell needs
 * no separate boolean field.
 */
export const VALUE_OPTIONS = {
  tones: z
    .record(z.string(), TONE)
    .optional()
    .describe(
      'With format "badge": the tone of each value, e.g. {"paid": "success", "overdue": "error"}; "neutral", "info", "success", "warning" or "error". A value not listed is "neutral".',
    ),
  labels: z
    .record(z.string(), z.string())
    .optional()
    .describe(
      'With format "badge" or no format: the text shown for each value, e.g. {"paid": "Paid", "overdue": "Overdue"}. A value not listed is shown as it is. A number or true/false is looked up by its text ("3", "true"). Ignored with any other format.',
    ),
  emptyText: z
    .string()
    .optional()
    .describe(
      'Shown, muted, in place of a value that is empty (null, "", an empty list or no number), with any format, e.g. "-". Without it an empty table cell is blank and an empty fact is left out.',
    ),
};

/**
 * What a `date`, `dateTime` or `time` field holds. A date reads a calendar day, an instant, or a wall time; a dateTime an
 * instant or a wall time (a zone-less "2026-11-30T09:30"). Each takes more than one string form, so each is an `anyOf` of them.
 */
const DAY = {type: 'string', format: 'date'};
const INSTANT = {type: 'string', format: 'date-time'};
const WALL_TIME = {type: 'string', pattern: String.raw`^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$`};
export const TEMPORAL_CASES = {
  date: {anyOf: [DAY, INSTANT, WALL_TIME]},
  dateTime: {anyOf: [INSTANT, WALL_TIME]},
  time: 'time',
};

/** What the other new formats hold: `boolean` a boolean, `list` an array of strings or numbers, `badge` a string, number or boolean. */
export const SHAPE_CASES = {
  boolean: 'boolean',
  list: {type: 'array', items: {type: ['string', 'number']}},
  badge: {type: ['string', 'number', 'boolean']},
};

/** What a misplaced `tones` or `labels` is reported as, for a column or fact named `where`; empty when both are placed well. */
export function misplacedOptions(where: string, entry: unknown): string[] {
  if (entry == null || typeof entry !== 'object') return [];
  const {format, tones, labels} = entry as Record<string, unknown>;
  const out: string[] = [];
  if (tones !== undefined && format !== 'badge') out.push(`${where} has tones, which only apply with format "badge"`);
  if (labels !== undefined && format !== 'badge' && format !== undefined)
    out.push(`${where} has labels, which only apply with format "badge" or no format`);
  return out;
}

/** What `currency` reads and what `money` reads, for the describe text of every format prop that offers money. */
export const CURRENCY_OR_MONEY =
  'currency is a plain number in the app\'s currency; for an amount with its own currency, use money, which reads {"minorUnits", "currency"}, e.g. {"minorUnits": 15000, "currency": "USD"} is $150.00.';

/**
 * A component's `com_jwcarman_valueSchema` metadata: what the paths its props bind hold, as JSON Schema, for tools that derive a
 * surface's data-model schema (https://jwcarman.org/a2ui-surface-schema/). Inference covers most props; these
 * annotations steer the rest (a table's rows, a date's format, a page number the user changes).
 */
export function valueSchema(binds: Record<string, unknown>): {
  extensions: {com_jwcarman_valueSchema: {binds: Record<string, unknown>}};
} {
  return {extensions: {com_jwcarman_valueSchema: {binds}}};
}

/** What each number format shows: the value type a field of that format holds. */
export const NUMBER_CASES = {
  integer: 'integer',
  decimal: 'number',
  currency: 'number',
  percent: 'number',
  compact: 'number',
};

/** What a `money` field holds: an amount in minor units (cents) and its ISO 4217 currency code. */
export const MONEY_SCHEMA = {
  type: 'object',
  properties: {minorUnits: {type: 'integer'}, currency: {type: 'string', pattern: '^[A-Z]{3}$'}},
  required: ['minorUnits', 'currency'],
  additionalProperties: false,
};

/** What a `phone`, `email` or `url` field holds: an E.164 number, an email address, a web address. */
export const CONTACT_CASES = {
  phone: {type: 'string', pattern: String.raw`^\+[1-9]\d{7,14}$`},
  email: {type: 'string', format: 'email'},
  url: {type: 'string', format: 'uri'},
};

/** Direction, wherever direction is chosen. */
export const ORIENTATION = shared('orientation', z.enum(['horizontal', 'vertical']));

const WEIGHT_NUMBER = specDef(
  'Weight',
  shared(
    'weight',
    z
      .number()
      .positive()
      .describe(
        'Inside a Row or Column, a child with a weight grows by that factor: weight 2 takes twice the space of weight 1. Ignored anywhere else.',
      ),
  ),
);

/** The optional `weight` every component accepts. */
export const WEIGHT = WEIGHT_NUMBER.optional();

const VISIBLE_BOOLEAN = specDef(
  'Visible',
  shared(
    'visible',
    C.DynamicBoolean.describe(
      'false leaves the component out of the screen, with everything inside it; bind it, e.g. {"@path": "/order/canCancel"}, or use a function such as not, to show it only while the data says so; a path that holds nothing hides it. Shown when left out.',
    ),
  ),
);

/** The optional `visible` every component accepts: false leaves it out of the screen. */
export const VISIBLE = VISIBLE_BOOLEAN.optional();

/** The props every component schema carries, `visible` then `weight`, last; spread it at the end of each schema's shape. */
export const COMMON = {visible: VISIBLE, weight: WEIGHT};

/** True when the schema is the shared `visible`, however it was wrapped with `.optional()` or `.describe()`. */
export function isSharedVisible(schema: z.ZodTypeAny): boolean {
  return (unwrapSchema(schema)._def as Record<string, unknown>)[MARKER] === 'visible';
}

/** True when the schema is the shared `weight`, however it was wrapped with `.optional()` or `.describe()`. */
export function isSharedWeight(schema: z.ZodTypeAny): boolean {
  const inner = unwrapSchema(schema);
  return isZod(inner, 'ZodNumber') && ((inner as z.ZodTypeAny)._def as Record<string, unknown>)[MARKER] === 'weight';
}

/** A list prop (`items`, `options`, `data`): a literal array, or a binding read from the data model. */
export function listOf<T extends z.ZodTypeAny>(item: T): z.ZodUnion<[z.ZodArray<T>, typeof C.DataBinding]> {
  return z.union([z.array(item), C.DataBinding]);
}

/**
 * A list of items that each name a child component (Tabs' and Accordion's sections): a literal array only. A child id
 * read from the data model is never resolved to a component, so a bound list could only show empty bodies.
 */
export function childItems<T extends z.ZodTypeAny>(item: T): z.ZodArray<T> {
  return shared('childItems', z.array(item));
}

/** True when the schema was built with `childItems`, however it was wrapped with `.optional()` or `.describe()`. */
export function isChildItems(schema: z.ZodTypeAny): boolean {
  return (unwrapSchema(schema)._def as Record<string, unknown>)[MARKER] === 'childItems';
}

/** Strips `.optional()`, `.nullable()` and `.default()` wrappers; `.describe()` keeps the type, so it needs no stripping. */
export function unwrapSchema(schema: z.ZodTypeAny): z.ZodTypeAny {
  let current = schema;
  for (;;) {
    if (isZod(current, 'ZodOptional') || isZod(current, 'ZodNullable')) current = current.unwrap();
    else if (isZod(current, 'ZodDefault')) current = current.removeDefault();
    else return current;
  }
}

/**
 * True when `schema` is the shared enum `shared`, however it was wrapped with `.optional()` or `.describe()`. A shared
 * enum carries a mark on its definition that survives `.describe()` clones; a fresh `z.enum` with the same values has none.
 */
export function isSharedEnum(schema: z.ZodTypeAny, shared: z.ZodTypeAny): boolean {
  const inner = unwrapSchema(schema);
  return isZod(inner, 'ZodEnum') && markOf(shared) !== undefined && markOf(inner) === markOf(shared);
}

/**
 * A choice that may depend on the data: the value itself, or a list of rules, `[{"if": <DynamicBoolean>, "then": <value>},
 * ..., {"then": <value>}]`. The first rule whose `if` is true (or absent) gives the value; none matching leaves the prop
 * as if left out. The union keeps the choice's shared mark, so `isConditionalOf` still recognises it.
 */
export function conditional<T extends z.ZodTypeAny>(
  choice: T,
): z.ZodUnion<[T, z.ZodArray<z.ZodObject<{if: z.ZodOptional<typeof C.DynamicBoolean>; then: T}, 'strict'>>]> {
  const allowed = isZod(choice, 'ZodEnum') ? choice.options.join(', ') : undefined;
  const message =
    allowed === undefined ? 'invalid value' : `must be one of ${allowed}, or a list of {"if", "then"} rules`;
  const rule = z.object({if: C.DynamicBoolean.optional(), then: choice}).strict();
  const union = z.union([choice, z.array(rule).min(1)], {errorMap: () => ({message})});
  const mark = markOf(choice);
  if (mark !== undefined) Object.defineProperty(union._def, MARKER, {value: `conditional:${mark}`, enumerable: true});
  return union;
}

/** True when the schema was built with `conditional(shared)`, however it was wrapped with `.optional()` or `.describe()`. */
export function isConditionalOf(schema: z.ZodTypeAny, shared: z.ZodTypeAny): boolean {
  const inner = unwrapSchema(schema);
  const mark = markOf(shared);
  return isZod(inner, 'ZodUnion') && mark !== undefined && markOf(inner) === `conditional:${mark}`;
}

/** True when the schema was built with `listOf`, however it was wrapped with `.optional()` or `.describe()`. */
export function isListOf(schema: z.ZodTypeAny): boolean {
  const inner = unwrapSchema(schema);
  if (!isZod(inner, 'ZodUnion')) return false;
  const options = inner.options as z.ZodTypeAny[];
  return options.length === 2 && isZod(options[0], 'ZodArray') && options[1] === C.DataBinding;
}

/**
 * The shape with its required props first and its optional props after, each group in its given order, and `weight`
 * last. Agents may call a component positionally, in prop order, so no required prop may follow an optional one.
 */
function requiredFirst<S extends z.ZodRawShape>(shape: S): S {
  const keys = Object.keys(shape).filter(k => k !== 'weight');
  const ordered = [
    ...keys.filter(k => !shape[k]!.isOptional()),
    ...keys.filter(k => shape[k]!.isOptional()),
    ...('weight' in shape ? ['weight'] : []),
  ];
  return Object.fromEntries(ordered.map(k => [k, shape[k]])) as S;
}

const inputs = new WeakSet<ComponentApi>();
const containers = new WeakSet<ComponentApi>();

/** True for an API made by `defineInput`. */
export const isInputApi = (api: ComponentApi): boolean => inputs.has(api);

/** True for an API made by `defineContainer`. */
export const isContainerApi = (api: ComponentApi): boolean => containers.has(api);

/**
 * An input: `label` (required), a bound `value`, `description`, `disabled`, `@checks`, `@accessibility` and `action`, plus
 * `extra`. Required props come first: `label`, `value`, then `extra`'s required props; the optional ones follow, then
 * `extra`'s optional props, then `visible` and `weight` last.
 */
export function defineInput<V extends z.ZodTypeAny, E extends z.ZodRawShape>(
  name: string,
  valueSchema: V,
  extra: E,
  describe: string,
  metadata?: ComponentApi['metadata'],
) {
  const api = {
    name,
    schema: z
      .object(
        requiredFirst({
          label: C.DynamicString.describe('What the input is for, shown above it, e.g. "Email".'),
          value: valueSchema,
          description: C.DynamicString.optional().describe(
            'Helper text shown below the input; the first check error replaces it while the input is invalid.',
          ),
          disabled: C.DynamicBoolean.optional().describe('True to disable the input: it cannot be changed or focused.'),
          '@checks': z
            .array(C.CheckRule)
            .optional()
            .describe('Validation checks. Put the error message in each check.'),
          '@accessibility': C.AccessibilityAttributes.optional(),
          action: C.Action.optional().describe(
            'Sent after each change, once the new value is written. Leave it out unless every change should reach you; a Button usually sends the form.',
          ),
          ...extra,
          ...COMMON,
        }),
      )
      .strict()
      .describe(describe),
    ...(metadata ? {metadata} : {}),
  };
  inputs.add(api);
  return api;
}

/**
 * A container: `title`, `description`, one `child`, and `actions` (ids of Buttons), plus `extra`, which may also
 * redefine a shared prop (Dialog and Drawer make `title` required). Required props come first: `extra`'s required
 * props, then `child`; then the optional `title`, `description`, `actions`, `extra`'s optional props, then `visible` and `weight` last.
 */
export function defineContainer<E extends z.ZodRawShape>(name: string, extra: E, describe: string) {
  // extra's required props lead (Dialog: trigger, title), ahead of child; a later spread keeps a key's first position.
  const lead = Object.fromEntries(Object.entries(extra).filter(([, s]) => !s.isOptional()));
  const api = {
    name,
    schema: z
      .object(
        requiredFirst({
          ...(lead as Partial<E>),
          title: C.DynamicString.optional().describe("The container's heading."),
          description: C.DynamicString.optional().describe('Supporting text under the title.'),
          child: C.ComponentId.describe('Id of the one component shown inside.'),
          actions: C.ChildList.optional().describe("Ids of Buttons shown as the container's actions."),
          ...extra,
          ...COMMON,
        }),
      )
      .strict()
      .describe(describe),
  };
  containers.add(api);
  return api;
}

/** The one conventions paragraph every Chakra catalog starts its instructions with. */
export const CONVENTIONS =
  'Conventions for every component: tone is one of neutral, info, success, warning, error (default neutral). A component\'s own tone, and Stat\'s trend, may instead be a list of {"if", "then"} rules where the first rule whose if is true gives the value and a last rule without if is the otherwise; the tone of an item in a list (a menu item, a timeline event) stays one word. ' +
  "size is sm, md or lg. format is integer, decimal, currency, percent (a fraction: 0.25 is 25%) or compact; currency is a plain number in the app's currency. " +
  'Where a format also offers money, money is an amount in its own currency, {"minorUnits", "currency"}: {"minorUnits": 15000, "currency": "USD"} is $150.00. Table columns and listed facts also offer phone, email and url, shown as links; date, dateTime and time; badge, list and boolean. ' +
  'A column or fact\'s tones map is a lookup by the value itself ({"paid": "success"}), not an {"if", "then"} rule list. ' +
  'Every items, options or data prop is either a literal array or {"@path": "/..."} read from the data model, except items that name child components, which are always literal. ' +
  'Every input takes a required label, a bound value, and optional description, disabled, @checks, @accessibility and action. ' +
  'action is optional on every component that has one, whatever any general rule says: leave it out unless something should be sent, and never pass a placeholder event such as a "click" event that nothing needs. ' +
  'Every component takes visible: false leaves it, and everything inside it, off the screen; bind it to a path or a function such as not to show it only while the data says so. A hidden input keeps its value, and checks that read that value still apply.';
