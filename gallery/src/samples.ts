import {GALLERY_CATALOG_ID} from './catalog';

export type Sample = {title: string; messages: unknown[]};
export type ComponentEntry = {name: string; samples: Sample[]};
export type Group = {label: string; components: ComponentEntry[]};

const files = import.meta.glob<Sample[]>(['../../packages/*/samples/*.json', '../../packages/core/samples/layout/*.json'], {eager: true, import: 'default'});

// `dir` is the samples folder under packages/. Only Core's samples use the basic catalog id.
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

/**
 * The data and chart samples name a test catalog id; the gallery renders them with its own catalog, so their
 * `createSurface` messages are pointed at it. Core samples keep the basic catalog id.
 */
function toGalleryCatalog(message: unknown): unknown {
  if (typeof message !== 'object' || message === null || !('createSurface' in message)) return message;
  const {createSurface} = message as {createSurface: Record<string, unknown>};
  return {...message, createSurface: {...createSurface, catalogId: GALLERY_CATALOG_ID}};
}

function entries(dir: string, remap: boolean): ComponentEntry[] {
  const prefix = `../../packages/${dir}/`;
  return Object.entries(files)
    .filter(([path]) => path.startsWith(prefix) && !path.slice(prefix.length).includes('/'))
    .map(([path, samples]) => ({
      name: path.slice(prefix.length, -'.json'.length),
      samples: remap ? samples.map(s => ({...s, messages: s.messages.map(toGalleryCatalog)})) : samples,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Every component with samples, grouped: Core, Layout, then one group per collection package. */
export const SAMPLE_GROUPS: Group[] = GROUPS.map(g => ({label: g.label, components: entries(g.dir, g.dir !== 'core/samples')}));

export function findComponent(name: string): ComponentEntry | undefined {
  for (const g of SAMPLE_GROUPS) {
    const found = g.components.find(c => c.name === name);
    if (found) return found;
  }
  return undefined;
}
