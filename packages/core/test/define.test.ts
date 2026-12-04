// @vitest-environment node
import {readdirSync, readFileSync} from 'node:fs';
import {dirname, join, relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {describe, expect, it} from 'vitest';
import {z} from 'zod';
import {basicCatalog} from '@a2ui/web_core/v1_0';
import {defineCatalog, rowsAt} from '../src/catalog/index';
import type {Collection} from '../src/catalog/index';

const fake = (name: string, extra = {}): Collection => ({name, apis: [{name: 'Stat', schema: z.object({label: z.string()})}], ...extra});

describe('defineCatalog', () => {
  const def = defineCatalog({id: 'https://example.test/cat/v1', collections: [fake('a', {instructions: 'Use Stat for headline numbers.'})]});

  it('derives a catalog with the basic and collection components', () => {
    expect(def.catalog.id).toBe('https://example.test/cat/v1');
    expect([...def.catalog.components.keys()]).toEqual(expect.arrayContaining(['Text', 'Row', 'Stat']));
  });

  it('keeps the basic catalog guidance, ahead of the catalog line and collection instructions', () => {
    expect(basicCatalog.instructions).toBeTruthy();
    expect(def.instructions.startsWith(basicCatalog.instructions ?? '')).toBe(true);
    expect(def.instructions).toContain('Catalog Guidelines');
    expect(def.instructions.indexOf('Use catalog')).toBeGreaterThan(def.instructions.indexOf('Catalog Guidelines'));
    expect(def.catalog.instructions).toBe(def.instructions);
  });

  it('builds the agent instructions', () => {
    expect(def.instructions).toContain('Use catalog "https://example.test/cat/v1" for every surface.');
    expect(def.instructions).toContain('Use Stat for headline numbers.');
    const extra = defineCatalog({id: 'x', collections: [], instructions: 'Be brief.'});
    expect(extra.instructions.split('\n').slice(-2)).toEqual(['Use catalog "x" for every surface.', 'Be brief.']);
  });

  it('throws naming both definers on a clash', () => {
    expect(() => defineCatalog({id: 'x', collections: [fake('a'), fake('b')]})).toThrow('Component "Stat" is defined by both "a" and "b"');
    expect(() => defineCatalog({id: 'x', collections: [{name: 'c', apis: [{name: 'Text', schema: z.object({})}]}]})).toThrow(
      'Component "Text" is defined by both "basic" and "c"',
    );
  });

  it('combines the collection validators in order', () => {
    const v = defineCatalog({id: 'x', collections: [fake('a', {validate: () => ['p1']}), {name: 'b', apis: [], validate: () => ['p2']}]});
    expect(v.validate([], {})).toEqual(['p1', 'p2']);
  });
});

describe('rowsAt', () => {
  it('resolves a slash path', () => {
    expect(rowsAt({a: {b: [1]}}, '/a/b')).toEqual([1]);
  });
  it('is undefined for a missing step or non-path', () => {
    expect(rowsAt({a: 1}, '/a/b/c')).toBeUndefined();
    expect(rowsAt({a: 1}, undefined)).toEqual({a: 1});
  });
});

describe('catalog entry is React-free', () => {
  it('imports no react or chakra module anywhere under src/catalog', () => {
    const dir = fileURLToPath(new URL('../src/catalog', import.meta.url));
    const files = readdirSync(dir, {recursive: true, encoding: 'utf8'}).filter(f => /\.tsx?$/.test(f));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      const src = readFileSync(join(dir, f), 'utf8');
      // every module specifier: `from 'x'`, side-effect `import 'x'`, dynamic `import('x')`, `require('x')`
      const specifiers = [...src.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)['"]([^'"]+)['"]/g)].map(m => m[1] ?? '');
      for (const spec of specifiers) {
        expect(spec, f).not.toMatch(/^(react|react-dom|@a2ui\/react|@chakra-ui\/.*|react-icons.*)(\/.*)?$/);
        // relative imports may go up within src/catalog (chakra/ uses ../define) but never out of it
        if (spec.startsWith('.')) expect(relative(dir, join(dirname(join(dir, f)), spec)), f).not.toMatch(/^\.\./);
      }
    }
  });
});
