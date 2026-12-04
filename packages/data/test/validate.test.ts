import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {describe, expect, it} from 'vitest';
import {data} from '../src/catalog';
import type {A2uiComponent} from '@jwcarman/a2ui-chakra/catalog';

const table = (extra: Record<string, unknown> = {}): A2uiComponent => ({
  id: 't',
  component: 'DataTable',
  columns: [
    {key: 'name', label: 'Name'},
    {key: 'total', label: 'Total'},
  ],
  rows: {'@path': '/rows'},
  ...extra,
});
const validate = (components: A2uiComponent[], model: unknown) => data.validate?.(components, model) ?? [];

describe('data.validate (DataTable)', () => {
  it('flags a rows binding that points at nothing', () => {
    const out = validate([table()], {});
    expect(out).toHaveLength(1);
    expect(out[0]).toContain('nothing was ever put there');
  });

  it('flags rows missing a column key by name', () => {
    const out = validate([table()], {rows: [{name: 'a'}]});
    expect(out).toHaveLength(1);
    expect(out[0]).toContain('total');
  });

  it('accepts good rows', () => {
    expect(validate([table()], {rows: [{name: 'a', total: 1}]})).toEqual([]);
  });

  it('ignores other components and literal rows', () => {
    expect(validate([{id: 'x', component: 'Text', text: 'hi'}, table({rows: [{name: 'a', total: 1}]})], {})).toEqual([]);
  });

  it('never mentions SQL', () => {
    const out = [...validate([table()], {}), ...validate([table()], {rows: [{name: 'a'}]})];
    for (const m of out) expect(m).not.toMatch(/sql|@result/i);
  });
});

describe('apis', () => {
  const src = readFileSync(join(import.meta.dirname, '../src/catalog/apis.ts'), 'utf8');
  it('mention no SQL or @result in descriptions', () => {
    expect(src).not.toMatch(/sql|@result/i);
    expect(data.instructions ?? '').not.toMatch(/sql|@result/i);
    expect(data.instructions ?? '').not.toMatch(/partial-year|spend|revenue/i);
  });
  it('are named Stat, Insight and DataTable', () => {
    expect(data.apis.map(a => a.name)).toEqual(['Stat', 'Insight', 'DataTable']);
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
