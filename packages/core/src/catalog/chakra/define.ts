import {basicCatalog} from '@a2ui/web_core/v1_0';
import type {CatalogDefinition, Collection, ComponentApi, Validator} from '../define';
import {CONVENTIONS} from './rules';

export type Family = 'layout' | 'text' | 'inputs' | 'overlays' | 'navigation' | 'status' | 'data';

export type FamilyDef = {name: Family; apis: ComponentApi[]; instructions: string; validate?: Validator};

export type ChakraCatalogDefinition = CatalogDefinition & {families: Family[]};

export const ALL_FAMILIES: Family[] = ['layout', 'text', 'inputs', 'overlays', 'navigation', 'status', 'data'];

/** The families, filled in by the component modules. */
export const FAMILIES: Record<Family, FamilyDef> = {
  layout: {name: 'layout', apis: [], instructions: ''},
  text: {name: 'text', apis: [], instructions: ''},
  inputs: {name: 'inputs', apis: [], instructions: ''},
  overlays: {name: 'overlays', apis: [], instructions: ''},
  navigation: {name: 'navigation', apis: [], instructions: ''},
  status: {name: 'status', apis: [], instructions: ''},
  data: {name: 'data', apis: [], instructions: ''},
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
  const owners = new Map<string, string>();
  for (const collection of collections) {
    for (const api of collection.apis) {
      const first = owners.get(api.name);
      if (first !== undefined) throw new Error(`Component "${api.name}" is defined by both "${first}" and "${collection.name}"`);
      owners.set(api.name, collection.name);
    }
  }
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
