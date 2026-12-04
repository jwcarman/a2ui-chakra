import {FAMILIES} from '@jwcarman/a2ui-chakra/catalog';
import type {Family} from '@jwcarman/a2ui-chakra/catalog';
import {GALLERY_CATALOG_ID, GALLERY_CHAKRA_CATALOG_ID} from './catalog';

export type Sample = {title: string; messages: unknown[]};
/** `route` is the component's address in the gallery: its name, prefixed for the Chakra catalog, whose names repeat the older groups'. */
export type ComponentEntry = {name: string; route: string; samples: Sample[]};
export type Group = {label: string; components: ComponentEntry[]};

const files = import.meta.glob<Sample[]>(['../../packages/*/samples/*.json', '../../packages/core/samples/layout/*.json', '../../packages/core/samples/chakra/*.json'], {eager: true, import: 'default'});

// `dir` is the samples folder under packages/.
const CHAKRA_DIR = 'core/samples/chakra';

const GROUPS = [
  {label: 'Core', dir: 'core/samples'},
  {label: 'Layout', dir: 'core/samples/layout'},
  {label: 'Data', dir: 'data/samples'},
  {label: 'Charts', dir: 'charts/samples'},
  {label: 'Status', dir: 'status/samples'},
  {label: 'Content', dir: 'content/samples'},
  {label: 'Forms', dir: 'forms/samples'},
  {label: 'Navigation', dir: 'navigation/samples'},
] as const;

/** The Chakra catalog's groups, one per family that has samples: the components come from the family that owns them. */
const CHAKRA_GROUPS: {label: string; family: Family}[] = [
  {label: 'Chakra · Layout', family: 'layout'},
  {label: 'Chakra · Text', family: 'text'},
  {label: 'Chakra · Inputs', family: 'inputs'},
  {label: 'Chakra · Overlays', family: 'overlays'},
  {label: 'Chakra · Navigation', family: 'navigation'},
  {label: 'Chakra · Status', family: 'status'},
  {label: 'Chakra · Data', family: 'data'},
];

/**
 * The data and chart samples name a test catalog id; the gallery renders them with its own catalog, so their
 * `createSurface` messages are pointed at it. Core samples keep the basic catalog id.
 */
function toCatalog(catalogId: string): (message: unknown) => unknown {
  return message => {
    if (typeof message !== 'object' || message === null || !('createSurface' in message)) return message;
    const {createSurface} = message as {createSurface: Record<string, unknown>};
    return {...message, createSurface: {...createSurface, catalogId}};
  };
}

/** Core's samples use the basic catalog id and the charts the Chakra catalog's; the older collection packages use the gallery's. */
function catalogFor(dir: string): string | undefined {
  if (dir === 'core/samples') return undefined;
  return dir === 'charts/samples' ? GALLERY_CHAKRA_CATALOG_ID : GALLERY_CATALOG_ID;
}

function entries(dir: string, catalogId: string | undefined, only?: Set<string>): ComponentEntry[] {
  const prefix = `../../packages/${dir}/`;
  return Object.entries(files)
    .filter(([path]) => path.startsWith(prefix) && !path.slice(prefix.length).includes('/'))
    .map(([path, samples]) => {
      const name = path.slice(prefix.length, -'.json'.length);
      return {
        name,
        route: dir === CHAKRA_DIR ? `chakra/${name}` : name,
        samples: catalogId ? samples.map(s => ({...s, messages: s.messages.map(toCatalog(catalogId))})) : samples,
      };
    })
    .filter(e => only === undefined || only.has(e.name))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Every component with samples, grouped: Core, Layout, one group per collection package, then one per Chakra catalog family. */
export const SAMPLE_GROUPS: Group[] = [
  ...GROUPS.map(g => ({label: g.label, components: entries(g.dir, catalogFor(g.dir))})),
  ...CHAKRA_GROUPS.map(g => ({label: g.label, components: entries(CHAKRA_DIR, GALLERY_CHAKRA_CATALOG_ID, new Set(FAMILIES[g.family].apis.map(a => a.name)))})),
];

/** The component at a gallery route (see `ComponentEntry.route`). */
export function findComponent(route: string): ComponentEntry | undefined {
  for (const g of SAMPLE_GROUPS) {
    const found = g.components.find(c => c.route === route);
    if (found) return found;
  }
  return undefined;
}
