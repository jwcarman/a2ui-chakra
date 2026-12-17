import {basicCatalog, spec} from '@a2ui/web_core/v1_0';
import {assertUniqueNames} from '../define';
import type {CatalogDefinition, Collection, ComponentApi, Validator} from '../define';
import {DATA_APIS, DATA_GUIDANCE, DATA_INTRO, validateData, validateStatMoney, validateTableMoney} from './data';
import {
  DATE_TIME_INSTANT_GUIDANCE,
  DateTimeInputApi,
  DateTimeInstantApi,
  INPUTS_APIS,
  INPUTS_GUIDANCE,
  INPUTS_INTRO,
  validateInputs,
} from './inputs';
import {LAYOUT_APIS, LAYOUT_GUIDANCE, LAYOUT_INTRO} from './layout';
import {NAVIGATION_APIS, NAVIGATION_GUIDANCE, NAVIGATION_INTRO} from './navigation';
import {OVERLAYS_APIS, OVERLAYS_GUIDANCE, OVERLAYS_INTRO} from './overlays';
import {CONVENTIONS} from './rules';
import {STATUS_APIS, STATUS_GUIDANCE, STATUS_INTRO} from './status';
import {TEXT_APIS, TEXT_GUIDANCE, TEXT_INTRO, validateText} from './text';

export type Family = 'layout' | 'text' | 'inputs' | 'overlays' | 'navigation' | 'status' | 'data';

/**
 * A family: its components, the guidance an agent reads about them and the checks of surfaces that use them. The
 * guidance is an intro that names no component plus one line per component, and each check belongs to the component it
 * checks, so leaving a component out (`excludeComponents`) takes its line and its check with it.
 */
export type FamilyDef = {
  name: Family;
  apis: ComponentApi[];
  intro: string;
  guidance: Record<string, string>;
  validators?: Partial<Record<string, Validator>>;
  /** The family's guidance as an agent reads it: the intro, then a line per component. */
  readonly instructions: string;
};

/** What a DateTimeInput's date and time is: a zone-less wall time (`"local"`) or a UTC instant (`"instant"`). */
export type DateTimeMode = 'local' | 'instant';

export type ChakraCatalogDefinition = CatalogDefinition & {families: Family[]; dateTime?: DateTimeMode};

export const ALL_FAMILIES: Family[] = ['layout', 'text', 'inputs', 'overlays', 'navigation', 'status', 'data'];

/** The intro, then "- Name: line" for each of `apis` that has a line. */
const render = (f: Pick<FamilyDef, 'intro' | 'guidance'>, apis: ComponentApi[]): string =>
  [
    f.intro,
    ...apis.flatMap(a => (f.guidance[a.name] === undefined ? [] : [`- ${a.name}: ${f.guidance[a.name]}`])),
  ].join('\n');

function family(
  name: Family,
  apis: ComponentApi[],
  intro: string,
  guidance: Record<string, string>,
  validators?: Partial<Record<string, Validator>>,
): FamilyDef {
  return {
    name,
    apis,
    intro,
    guidance,
    ...(validators ? {validators} : {}),
    get instructions() {
      return render(this, this.apis);
    },
  };
}

/** The families. The component modules define each family's APIs; they do not import this file, so there is no cycle. */
export const FAMILIES: Record<Family, FamilyDef> = {
  layout: family('layout', LAYOUT_APIS, LAYOUT_INTRO, LAYOUT_GUIDANCE),
  text: family('text', TEXT_APIS, TEXT_INTRO, TEXT_GUIDANCE, {DataList: validateText}),
  inputs: family('inputs', INPUTS_APIS, INPUTS_INTRO, INPUTS_GUIDANCE, {Form: validateInputs}),
  overlays: family('overlays', OVERLAYS_APIS, OVERLAYS_INTRO, OVERLAYS_GUIDANCE),
  navigation: family('navigation', NAVIGATION_APIS, NAVIGATION_INTRO, NAVIGATION_GUIDANCE),
  status: family('status', STATUS_APIS, STATUS_INTRO, STATUS_GUIDANCE),
  data: family('data', DATA_APIS, DATA_INTRO, DATA_GUIDANCE, {
    Stat: validateStatMoney,
    DataTable: (components, dataModel) => [
      ...validateData(components, dataModel),
      ...validateTableMoney(components, dataModel),
    ],
  }),
};

/** The inputs family with DateTimeInput's date and time as a UTC instant, in its schema and its guidance line. */
const INSTANT_INPUTS: FamilyDef = family(
  'inputs',
  INPUTS_APIS.map(a => (a === DateTimeInputApi ? DateTimeInstantApi : a)),
  INPUTS_INTRO,
  {...INPUTS_GUIDANCE, DateTimeInput: DATE_TIME_INSTANT_GUIDANCE},
  FAMILIES.inputs.validators,
);

/** A family's definition in a catalog of `dateTime` mode. */
const familyFor = (f: Family, dateTime: DateTimeMode): FamilyDef =>
  f === 'inputs' && dateTime === 'instant' ? INSTANT_INPUTS : FAMILIES[f];

/** A family as a collection, without the components in `dropped`: their guidance lines and checks go with them. */
function asCollection(f: FamilyDef, dropped: ReadonlySet<string>): Collection {
  const apis = f.apis.filter(a => !dropped.has(a.name));
  const checks = apis.flatMap(a => {
    const check = f.validators?.[a.name];
    return check ? [check] : [];
  });
  return {
    name: f.name,
    apis,
    instructions: render(f, apis),
    ...(checks.length
      ? {validate: (components, dataModel) => checks.flatMap(check => check(components, dataModel))}
      : {}),
  };
}

/**
 * Builds the Chakra catalog: every family not excluded plus the extensions, the conventions and family guidance as
 * instructions, and a combined validator. Keeps the basic catalog's functions, not its components. `excludeFamilies` leaves
 * whole families out; `excludeComponents` leaves single components out, with their guidance and checks, so an
 * extension can supply its own component of that name. `dateTime: "instant"` makes DateTimeInput's date and time a UTC
 * instant rather than a zone-less wall time (default `"local"`). Throws when two owners define the same component, or when
 * `excludeComponents` names a component no family defines.
 */
export function defineChakraCatalog(opts: {
  id: string;
  excludeFamilies?: Family[];
  excludeComponents?: string[];
  extensions?: Collection[];
  instructions?: string;
  dateTime?: DateTimeMode;
}): ChakraCatalogDefinition {
  const dateTime = opts.dateTime ?? 'local';
  const dropped = new Set(opts.excludeComponents ?? []);
  const known = new Set(ALL_FAMILIES.flatMap(f => FAMILIES[f].apis.map(a => a.name)));
  for (const name of dropped)
    if (!known.has(name)) throw new Error(`Cannot exclude "${name}": no family defines a component of that name`);
  // A family whose every component is excluded is left out, as if the family were.
  const families = ALL_FAMILIES.filter(
    f => !opts.excludeFamilies?.includes(f) && FAMILIES[f].apis.some(a => !dropped.has(a.name)),
  );
  // An extension named like an included family would be rendered with that family's implementations, not its own.
  for (const e of opts.extensions ?? []) {
    if ((families as string[]).includes(e.name))
      throw new Error(`Extension "${e.name}" has the name of an included family; give it another name`);
  }
  const collections: Collection[] = [
    ...families.map(f => asCollection(familyFor(f, dateTime), dropped)),
    ...(opts.extensions ?? []),
  ];
  assertUniqueNames(collections);
  const instructions = [
    CONVENTIONS,
    `Use catalog "${opts.id}" for every surface.`,
    ...collections.flatMap(c => (c.instructions ? [c.instructions] : [])),
    ...(opts.instructions ? [opts.instructions] : []),
  ].join('\n');
  // `spec(…, {mixins: []})` has toJson write each component the way A2UI's own catalogs are written, rather than through a
  // plain zod-to-JSON-Schema pass that inlines every shared schema: a prop built on one of `C`'s named schemas (see
  // ./common) becomes a `$ref` to it, the component's own description is kept, and nothing about validation changes.
  const catalog = basicCatalog.derive({
    catalogId: opts.id,
    components: collections.flatMap(c => c.apis).map(a => ({...a, schema: spec(a.schema, {mixins: []})})),
    functions: [...basicCatalog.functions.keys()],
    instructions,
  });
  const validate: Validator = (components, dataModel) =>
    collections.flatMap(c => c.validate?.(components, dataModel) ?? []);
  return {id: opts.id, collections, catalog, instructions, validate, families, dateTime};
}
