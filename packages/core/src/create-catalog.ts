import type {ReactCatalogComponent, ReactComponentImplementation} from '@a2ui/react';
import {basicCatalog} from '@a2ui/web_core/v1_0';
import type {Catalog as WebCatalog} from '@a2ui/web_core/v1_0';
import {BASIC_ADAPTERS} from './basic-adapter/index';
import {BASIC_CATALOG_ID} from './catalog/define';
import type {ChakraCatalogDefinition, Family} from './catalog/index';
import {FAMILY_UI, INSTANT_INPUTS_UI} from './chakra/index';
import {withNode} from './chakra/node';
import {withVisible} from './chakra/visible';

// Wrapped once per implementation: @a2ui/react registers a custom element per implementation object, so a fresh
// wrapper on every createChakraCatalog call would register a fresh set of elements each time.
type Wrap = (impl: ReactComponentImplementation) => ReactComponentImplementation;

/** `wrap` applied to each implementation once, then the same object every time. */
function cached(wrap: Wrap): Wrap {
  const seen = new WeakMap<ReactComponentImplementation, ReactComponentImplementation>();
  return impl => {
    const hit = seen.get(impl);
    if (hit) return hit;
    const entry = wrap(impl);
    seen.set(impl, entry);
    return entry;
  };
}

/** A Chakra catalog entry: its node for the hooks, and the shared `visible`. */
const chakraEntry = cached(impl => withVisible(withNode(impl)));
/** A basic catalog entry: its node for the hooks; the basic catalog has no `visible`. */
const basicEntry = cached(withNode);

/** The React implementations of one extension's components, matched to the extension by name. */
export type CollectionUi = {name: string; implementations: ReactComponentImplementation[]};

/**
 * The catalog the browser renders a Chakra catalog definition with: every included family's components plus, for
 * each extension, its implementations from `uis`. Throws when an extension component has no implementation.
 */
export function createChakraCatalog(
  def: ChakraCatalogDefinition,
  uis: CollectionUi[] = [],
): WebCatalog<ReactCatalogComponent> {
  const families = def.families as string[];
  const implementations: ReactComponentImplementation[] = [];
  for (const collection of def.collections) {
    // A family is built in; every other collection is an extension that brings its own UI.
    const pool = families.includes(collection.name)
      ? familyUi(collection.name as Family, def)
      : uis.find(u => u.name === collection.name)?.implementations;
    for (const api of collection.apis) {
      const impl = pool?.find(i => i.name === api.name);
      if (!impl) throw new Error(`No implementation for "${api.name}" (collection "${collection.name}")`);
      implementations.push(chakraEntry(impl));
    }
  }
  return derive(def.id, implementations, def.instructions);
}

/** A family's implementations; in a catalog whose datetimes are instants, the inputs' DateTimeInput writes instants. */
const familyUi = (family: Family, def: ChakraCatalogDefinition): ReactComponentImplementation[] =>
  family === 'inputs' && def.dateTime === 'instant' ? INSTANT_INPUTS_UI : FAMILY_UI[family];

/**
 * The stock A2UI basic catalog (`BASIC_CATALOG_ID`): its 18 components, instructions and functions, each component
 * rendered by an adapter onto the Chakra catalog's components. Register it beside a Chakra catalog to keep rendering
 * surfaces written for the basic catalog.
 */
export function createBasicCatalog(): WebCatalog<ReactCatalogComponent> {
  return derive(BASIC_CATALOG_ID, BASIC_ADAPTERS.map(basicEntry), basicCatalog.instructions);
}

function derive(
  catalogId: string,
  implementations: ReactComponentImplementation[],
  instructions: string | undefined,
): WebCatalog<ReactCatalogComponent> {
  // derive() types its components as API-or-implementation; every entry here is a React implementation, so cast once.
  return basicCatalog.derive({
    catalogId,
    components: implementations,
    functions: [...basicCatalog.functions.keys()],
    ...(instructions ? {instructions} : {}),
  }) as unknown as WebCatalog<ReactCatalogComponent>;
}
