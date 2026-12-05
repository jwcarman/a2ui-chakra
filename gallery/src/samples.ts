import {FAMILIES} from '@jwcarman/a2ui-chakra/catalog';
import type {Family} from '@jwcarman/a2ui-chakra/catalog';
import {GALLERY_CATALOG_ID} from './catalog';

export type Sample = {title: string; messages: unknown[]};
/** `route` is the component's address in the gallery: its name, prefixed for the basic catalog, whose names repeat the Chakra catalog's. */
export type ComponentEntry = {name: string; route: string; samples: Sample[]};
export type Group = {label: string; components: ComponentEntry[]};

const files = import.meta.glob<Sample[]>(
  [
    '../../packages/core/samples/*.json',
    '../../packages/core/samples/chakra/*.json',
    '../../packages/charts/samples/*.json',
  ],
  {eager: true, import: 'default'},
);

/** One group per family of the Chakra catalog: the components come from the family that owns them. */
const FAMILY_GROUPS: {label: string; family: Family}[] = [
  {label: 'Layout', family: 'layout'},
  {label: 'Text', family: 'text'},
  {label: 'Inputs', family: 'inputs'},
  {label: 'Overlays', family: 'overlays'},
  {label: 'Navigation', family: 'navigation'},
  {label: 'Status', family: 'status'},
  {label: 'Data', family: 'data'},
];

/**
 * The Chakra catalog's samples name a test catalog id; the gallery renders them with its own catalog, so their
 * `createSurface` messages are pointed at it. The basic samples keep the basic catalog id.
 */
function toCatalog(catalogId: string): (message: unknown) => unknown {
  return message => {
    if (typeof message !== 'object' || message === null || !('createSurface' in message)) return message;
    const {createSurface} = message as {createSurface: Record<string, unknown>};
    return {...message, createSurface: {...createSurface, catalogId}};
  };
}

/** The components with samples in `dir` (under packages/), optionally only those named in `only`, sorted by name. */
function entries(dir: string, opts: {catalogId?: string; routePrefix?: string; only?: Set<string>}): ComponentEntry[] {
  const prefix = `../../packages/${dir}/`;
  const {catalogId, routePrefix = '', only} = opts;
  return Object.entries(files)
    .filter(([path]) => path.startsWith(prefix) && !path.slice(prefix.length).includes('/'))
    .map(([path, samples]) => {
      const name = path.slice(prefix.length, -'.json'.length);
      return {
        name,
        route: `${routePrefix}${name}`,
        samples: catalogId ? samples.map(s => ({...s, messages: s.messages.map(toCatalog(catalogId))})) : samples,
      };
    })
    .filter(e => only === undefined || only.has(e.name))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Every component with samples, grouped: one group per Chakra catalog family, then Charts, then the basic catalog. */
export const SAMPLE_GROUPS: Group[] = [
  ...FAMILY_GROUPS.map(g => ({
    label: g.label,
    components: entries('core/samples/chakra', {
      catalogId: GALLERY_CATALOG_ID,
      only: new Set(FAMILIES[g.family].apis.map(a => a.name)),
    }),
  })),
  {label: 'Charts', components: entries('charts/samples', {catalogId: GALLERY_CATALOG_ID})},
  {label: 'Basic', components: entries('core/samples', {routePrefix: 'basic/'})},
];

/** The component at a gallery route (see `ComponentEntry.route`). */
export function findComponent(route: string): ComponentEntry | undefined {
  for (const g of SAMPLE_GROUPS) {
    const found = g.components.find(c => c.route === route);
    if (found) return found;
  }
  return undefined;
}
