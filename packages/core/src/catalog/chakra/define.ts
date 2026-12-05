import {basicCatalog} from '@a2ui/web_core/v1_0';
import {assertUniqueNames} from '../define';
import type {CatalogDefinition, Collection, ComponentApi, Validator} from '../define';
import {DATA_APIS, DATA_INSTRUCTIONS, validateData} from './data';
import {INPUTS_APIS, INPUTS_INSTRUCTIONS, validateInputs} from './inputs';
import {LAYOUT_APIS, LAYOUT_INSTRUCTIONS} from './layout';
import {NAVIGATION_APIS, NAVIGATION_INSTRUCTIONS} from './navigation';
import {OVERLAYS_APIS, OVERLAYS_INSTRUCTIONS} from './overlays';
import {CONVENTIONS} from './rules';
import {STATUS_APIS, STATUS_INSTRUCTIONS} from './status';
import {TEXT_APIS, TEXT_INSTRUCTIONS, validateText} from './text';

export type Family = 'layout' | 'text' | 'inputs' | 'overlays' | 'navigation' | 'status' | 'data';

export type FamilyDef = {name: Family; apis: ComponentApi[]; instructions: string; validate?: Validator};

export type ChakraCatalogDefinition = CatalogDefinition & {families: Family[]};

export const ALL_FAMILIES: Family[] = ['layout', 'text', 'inputs', 'overlays', 'navigation', 'status', 'data'];

/** The families. The component modules define each family's APIs; they do not import this file, so there is no cycle. */
export const FAMILIES: Record<Family, FamilyDef> = {
  layout: {name: 'layout', apis: LAYOUT_APIS, instructions: LAYOUT_INSTRUCTIONS},
  text: {name: 'text', apis: TEXT_APIS, instructions: TEXT_INSTRUCTIONS, validate: validateText},
  inputs: {name: 'inputs', apis: INPUTS_APIS, instructions: INPUTS_INSTRUCTIONS, validate: validateInputs},
  overlays: {name: 'overlays', apis: OVERLAYS_APIS, instructions: OVERLAYS_INSTRUCTIONS},
  navigation: {name: 'navigation', apis: NAVIGATION_APIS, instructions: NAVIGATION_INSTRUCTIONS},
  status: {name: 'status', apis: STATUS_APIS, instructions: STATUS_INSTRUCTIONS},
  data: {name: 'data', apis: DATA_APIS, instructions: DATA_INSTRUCTIONS, validate: validateData},
};

/**
 * Builds the Chakra catalog: every family not excluded plus the extensions, the conventions and family guidance as
 * instructions, and a combined validator. Keeps the basic catalog's functions, not its components. Throws when two
 * owners define the same component.
 */
export function defineChakraCatalog(opts: {
  id: string;
  exclude?: Family[];
  extensions?: Collection[];
  instructions?: string;
}): ChakraCatalogDefinition {
  const families = ALL_FAMILIES.filter(f => !opts.exclude?.includes(f));
  const collections: Collection[] = [
    ...families.map(f => ({name: FAMILIES[f].name, apis: FAMILIES[f].apis, instructions: FAMILIES[f].instructions, validate: FAMILIES[f].validate})),
    ...(opts.extensions ?? []),
  ];
  assertUniqueNames(collections);
  const instructions = [
    CONVENTIONS,
    `Use catalog "${opts.id}" for every surface.`,
    ...collections.flatMap(c => (c.instructions ? [c.instructions] : [])),
    ...(opts.instructions ? [opts.instructions] : []),
  ].join('\n');
  const catalog = basicCatalog.derive({
    catalogId: opts.id,
    components: collections.flatMap(c => c.apis),
    functions: [...basicCatalog.functions.keys()],
    instructions,
  });
  const validate: Validator = (components, dataModel) => collections.flatMap(c => c.validate?.(components, dataModel) ?? []);
  return {id: opts.id, collections, catalog, instructions, validate, families};
}
