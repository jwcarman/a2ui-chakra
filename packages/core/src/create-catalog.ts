import type {ReactCatalogComponent, ReactComponentImplementation} from '@a2ui/react';
import {basicCatalog} from '@a2ui/web_core/v1_0';
import type {Catalog as WebCatalog} from '@a2ui/web_core/v1_0';
import {BASIC_ADAPTERS} from './basic-adapter/index';
import {BASIC_CATALOG_ID} from './catalog/define';
import type {ChakraCatalogDefinition, Family} from './catalog/index';
import {FAMILY_UI} from './chakra/index';
import {withNode} from './chakra/node';
import {withVisible} from './chakra/visible';

/** The React implementations of one extension's components, matched to the extension by name. */
export type CollectionUi = {name: string; implementations: ReactComponentImplementation[]};

/**
 * The catalog the browser renders a Chakra catalog definition with: every included family's components plus, for
 * each extension, its implementations from `uis`. Throws when an extension component has no implementation.
 */
export function createChakraCatalog(def: ChakraCatalogDefinition, uis: CollectionUi[] = []): WebCatalog<ReactCatalogComponent> {
  const families = def.families as string[];
  const implementations: ReactComponentImplementation[] = [];
  for (const collection of def.collections) {
    // A family is built in; every other collection is an extension that brings its own UI.
    const pool = families.includes(collection.name) ? FAMILY_UI[collection.name as Family] : uis.find(u => u.name === collection.name)?.implementations;
    for (const api of collection.apis) {
      const impl = pool?.find(i => i.name === api.name);
      if (!impl) throw new Error(`No implementation for "${api.name}" (collection "${collection.name}")`);
      implementations.push(withVisible(withNode(impl)));
    }
  }
  return derive(def.id, implementations, def.instructions);
}

/**
 * The stock A2UI basic catalog (`BASIC_CATALOG_ID`): its 18 components, instructions and functions, each component
 * rendered by an adapter onto the Chakra catalog's components. Register it beside a Chakra catalog to keep rendering
 * surfaces written for the basic catalog.
 */
export function createBasicCatalog(): WebCatalog<ReactCatalogComponent> {
  return derive(BASIC_CATALOG_ID, BASIC_ADAPTERS.map(withNode), basicCatalog.instructions);
}

function derive(catalogId: string, implementations: ReactComponentImplementation[], instructions: string | undefined): WebCatalog<ReactCatalogComponent> {
  // derive() types its components as API-or-implementation; every entry here is a React implementation, so cast once.
  return basicCatalog.derive({
    catalogId,
    components: implementations,
    functions: [...basicCatalog.functions.keys()],
    ...(instructions ? {instructions} : {}),
  }) as unknown as WebCatalog<ReactCatalogComponent>;
}
