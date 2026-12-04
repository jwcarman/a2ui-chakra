import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {describe, expect, it} from 'vitest';
import {status} from '../src/catalog';

const src = readFileSync(join(import.meta.dirname, '../src/catalog/apis.ts'), 'utf8');

describe('apis', () => {
  it('are named Badge, Progress, Steps, Timeline, EmptyState and Alert', () => {
    expect(status.apis.map(a => a.name)).toEqual(['Badge', 'Progress', 'Steps', 'Timeline', 'EmptyState', 'Alert']);
  });
  it('use neutral wording, with no analytics or SQL terms', () => {
    for (const text of [src, status.instructions ?? '']) expect(text).not.toMatch(/sql|@result|revenue|spend|analytics|query/i);
  });
  it('ship instructions', () => {
    expect(status.instructions).toContain('Badge');
    expect(status.instructions).toContain('EmptyState');
    expect(status.instructions).toContain('Alert');
  });
  it('accept the same icon names as the basic Icon', () => {
    const empty = status.apis.find(a => a.name === 'EmptyState')!.schema;
    expect(empty.safeParse({title: 't', icon: 'folder'}).success).toBe(true);
    expect(empty.safeParse({title: 't', icon: 'nonsense'}).success).toBe(false);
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
