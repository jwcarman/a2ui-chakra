import {basicCatalog} from '@a2ui/web_core/v1_0';
import type {A2uiMetadata} from '@a2ui/web_core/v1_0';
import type {z} from 'zod';

/** One component as an agent writes it in a surface. */
export type A2uiComponent = {id: string; component: string; [prop: string]: unknown};

/** Checks a surface an agent produced; returns one message per problem (empty when it is fine). */
export type Validator = (components: A2uiComponent[], dataModel: unknown) => string[];

/**
 * A component's contract: its name, the Zod schema of its props and, optionally, its catalog metadata (such as the
 * `com_jwcarman_valueSchema` extension saying what its bound paths hold). No rendering code.
 */
export type ComponentApi = {name: string; schema: z.ZodTypeAny; metadata?: A2uiMetadata};

/** A named group of component APIs, with optional guidance for the agent and an optional validator. */
export type Collection = {name: string; apis: ComponentApi[]; instructions?: string; validate?: Validator};

/** The catalog type 0.17 builds. */
export type Catalog = ReturnType<typeof basicCatalog.derive>;

export type CatalogDefinition = {
  id: string;
  collections: Collection[];
  catalog: Catalog;
  instructions: string;
  validate: Validator;
};

/** The id of the stock basic catalog. */
export const BASIC_CATALOG_ID: string = basicCatalog.id;

/** Resolves a `/a/b` path against a data model; `undefined` when any step is missing. A path that is not a string has no steps, so it resolves to the model itself. */
export function rowsAt(dataModel: unknown, path: unknown): unknown {
  return (typeof path === 'string' ? path : '')
    .split('/')
    .filter(Boolean)
    .reduce<unknown>((o, k) => (o == null ? undefined : (o as Record<string, unknown>)[k]), dataModel);
}

/** Throws when two sources (a collection, family or the basic catalog) define a component of the same name. */
export function assertUniqueNames(sources: {name: string; apis: {name: string}[]}[]): void {
  const owners = new Map<string, string>();
  for (const source of sources) {
    for (const api of source.apis) {
      const first = owners.get(api.name);
      if (first !== undefined)
        throw new Error(`Component "${api.name}" is defined by both "${first}" and "${source.name}"`);
      owners.set(api.name, source.name);
    }
  }
}
