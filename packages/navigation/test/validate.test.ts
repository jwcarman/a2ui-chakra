import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {describe, expect, it} from 'vitest';
import {navigation} from '../src/catalog';

const src = readFileSync(join(import.meta.dirname, '../src/catalog/apis.ts'), 'utf8');
const schemaOf = (name: string) => navigation.apis.find(a => a.name === name)!.schema;
const event = {event: {name: 'go'}};

describe('apis', () => {
  it('are named Accordion, Breadcrumb, Pagination, Menu and Drawer', () => {
    expect(navigation.apis.map(a => a.name)).toEqual(['Accordion', 'Breadcrumb', 'Pagination', 'Menu', 'Drawer']);
  });
  it('use neutral wording, with no analytics or SQL terms', () => {
    for (const text of [src, navigation.instructions ?? '']) expect(text).not.toMatch(/sql|@result|revenue|spend|analytics|query/i);
  });
  it('ship instructions that prefer showing content and name the neighbours to use instead', () => {
    expect(navigation.instructions).toMatch(/Prefer showing content over hiding it/);
    for (const word of ['Accordion', 'Breadcrumb', 'Pagination', 'Menu', 'Drawer', 'Tabs', 'Modal', 'Buttons']) expect(navigation.instructions).toContain(word);
  });
  it('say in each overlapping description which neighbour to use instead', () => {
    expect(src).toMatch(/use Tabs when exactly one section is shown/);
    expect(src).toMatch(/use Buttons when there are only one or two/);
    expect(src).toMatch(/use Modal for a short confirmation or form/);
  });
  it('limit Accordion and Menu to 8 items and Breadcrumb to 6', () => {
    const sections = (n: number) => Array.from({length: n}, (_, i) => ({title: `S${i}`, child: `c${i}`}));
    const items = (n: number) => Array.from({length: n}, (_, i) => ({label: `L${i}`, action: event}));
    expect(schemaOf('Accordion').safeParse({items: sections(8)}).success).toBe(true);
    expect(schemaOf('Accordion').safeParse({items: sections(9)}).success).toBe(false);
    expect(schemaOf('Accordion').safeParse({items: []}).success).toBe(false);
    expect(schemaOf('Menu').safeParse({label: 'More', items: items(8)}).success).toBe(true);
    expect(schemaOf('Menu').safeParse({label: 'More', items: items(9)}).success).toBe(false);
    expect(schemaOf('Breadcrumb').safeParse({items: items(7)}).success).toBe(false);
  });
  it('require an action on every Menu item, but not on Breadcrumb items', () => {
    expect(schemaOf('Menu').safeParse({label: 'More', items: [{label: 'Edit'}]}).success).toBe(false);
    expect(schemaOf('Breadcrumb').safeParse({items: [{label: 'Home'}]}).success).toBe(true);
  });
  it('accept only start, end and bottom as Drawer placements, and only danger as a Menu tone', () => {
    expect(schemaOf('Drawer').safeParse({trigger: 'a', title: 'T', child: 'b', placement: 'bottom'}).success).toBe(true);
    expect(schemaOf('Drawer').safeParse({trigger: 'a', title: 'T', child: 'b', placement: 'top'}).success).toBe(false);
    expect(schemaOf('Menu').safeParse({label: 'More', items: [{label: 'Edit', action: event, tone: 'good'}]}).success).toBe(false);
  });
  it('need a whole page size of at least 1', () => {
    expect(schemaOf('Pagination').safeParse({count: 10, page: 1, pageSize: 0}).success).toBe(false);
    expect(schemaOf('Pagination').safeParse({count: 10, page: 1, pageSize: 2.5}).success).toBe(false);
    expect(schemaOf('Pagination').safeParse({count: 10, page: {'@path': '/p'}, pageSize: 5, action: event}).success).toBe(true);
  });
});

describe('catalog entry is React-free', () => {
  it('imports no react or chakra module anywhere under src/catalog', () => {
    const dir = join(import.meta.dirname, '../src/catalog');
    const files = readdirSync(dir, {recursive: true, encoding: 'utf8'}).filter(f => /\.tsx?$/.test(f));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      const text = readFileSync(join(dir, f), 'utf8');
      const specifiers = [...text.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)['"]([^'"]+)['"]/g)].map(m => m[1] ?? '');
      for (const spec of specifiers) {
        expect(spec, f).not.toMatch(/^(react|react-dom|@a2ui\/react|@chakra-ui\/.*|react-icons.*)(\/.*)?$/);
        expect(spec, f).not.toMatch(/^\.\.\//);
      }
    }
  });
});
