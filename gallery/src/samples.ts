import {GALLERY_CATALOG_ID} from './catalog';

export type Sample = {title: string; messages: unknown[]};
export type ComponentEntry = {name: string; samples: Sample[]};
export type Group = {label: string; components: ComponentEntry[]};

const files = import.meta.glob<Sample[]>('../../packages/*/samples/*.json', {eager: true, import: 'default'});

const GROUPS = [
  {label: 'Core', dir: 'core'},
  {label: 'Data', dir: 'data'},
  {label: 'Charts', dir: 'charts'},
  {label: 'Status', dir: 'status'},
  {label: 'Content', dir: 'content'},
  {label: 'Forms', dir: 'forms'},
  {label: 'Navigation', dir: 'navigation'},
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
  const prefix = `../../packages/${dir}/samples/`;
  return Object.entries(files)
    .filter(([path]) => path.startsWith(prefix))
    .map(([path, samples]) => ({
      name: path.slice(prefix.length, -'.json'.length),
      samples: remap ? samples.map(s => ({...s, messages: s.messages.map(toGalleryCatalog)})) : samples,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Every component with samples, grouped by package: Core, Data, Charts. */
export const SAMPLE_GROUPS: Group[] = GROUPS.map(g => ({label: g.label, components: entries(g.dir, g.dir !== 'core')}));

export function findComponent(name: string): ComponentEntry | undefined {
  for (const g of SAMPLE_GROUPS) {
    const found = g.components.find(c => c.name === name);
    if (found) return found;
  }
  return undefined;
}
