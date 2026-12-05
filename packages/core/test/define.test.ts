// @vitest-environment node
import {readdirSync, readFileSync} from 'node:fs';
import {dirname, join, relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {describe, expect, it} from 'vitest';
import {rowsAt} from '../src/catalog/index';

describe('the catalog entry', () => {
  it('no longer offers the old defineCatalog', async () => {
    expect(Object.keys(await import('../src/catalog/index'))).not.toContain('defineCatalog');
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
      const specifiers = [...src.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)['"]([^'"]+)['"]/g)].map(
        m => m[1] ?? '',
      );
      for (const spec of specifiers) {
        expect(spec, f).not.toMatch(/^(react|react-dom|@a2ui\/react|@chakra-ui\/.*|react-icons.*)(\/.*)?$/);
        // relative imports may go up within src/catalog (chakra/ uses ../define) but never out of it
        if (spec.startsWith('.')) expect(relative(dir, join(dirname(join(dir, f)), spec)), f).not.toMatch(/^\.\./);
      }
    }
  });
});
