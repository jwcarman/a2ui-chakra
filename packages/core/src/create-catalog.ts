import type {ReactCatalogComponent, ReactComponentImplementation} from '@a2ui/react';
import {basicCatalog} from '@a2ui/web_core/v1_0';
import type {Catalog as WebCatalog} from '@a2ui/web_core/v1_0';
import {BASIC_IMPLEMENTATIONS} from './basic';
import {BASIC_CATALOG_ID} from './catalog/define';
import type {CatalogDefinition} from './catalog/define';

/** The React implementations of one collection's components, matched to the collection by name. */
export type CollectionUi = {name: string; implementations: ReactComponentImplementation[]};

/**
 * The catalog the browser renders with: the basic components plus, for every collection in `def`, its
 * implementations from `uis`. Throws when a collection component has no implementation.
 */
export function createChakraCatalog(def?: CatalogDefinition, uis: CollectionUi[] = []): WebCatalog<ReactCatalogComponent> {
  const implementations: ReactComponentImplementation[] = [...BASIC_IMPLEMENTATIONS];
  for (const collection of def?.collections ?? []) {
    const ui = uis.find(u => u.name === collection.name);
    for (const api of collection.apis) {
      const impl = ui?.implementations.find(i => i.name === api.name);
      if (!impl) throw new Error(`No implementation for "${api.name}" (collection "${collection.name}")`);
      implementations.push(impl);
    }
  }
  // derive() types its components as API-or-implementation; every entry here is a React implementation, so cast once.
  const instructions = def?.instructions ?? basicCatalog.instructions;
  return basicCatalog.derive({
    catalogId: def?.id ?? BASIC_CATALOG_ID,
    components: implementations,
    functions: [...basicCatalog.functions.keys()],
    ...(instructions ? {instructions} : {}),
  }) as unknown as WebCatalog<ReactCatalogComponent>;
}
