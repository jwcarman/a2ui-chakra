import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {describe, expect, it} from 'vitest';
import {content} from '../src/catalog';
import type {A2uiComponent} from '@jwcarman/a2ui-chakra/catalog';

const src = readFileSync(join(import.meta.dirname, '../src/catalog/apis.ts'), 'utf8');

describe('apis', () => {
  it('are named Avatar, Blockquote, CodeBlock, Link, DataList and QrCode', () => {
    expect(content.apis.map(a => a.name)).toEqual(['Avatar', 'Blockquote', 'CodeBlock', 'Link', 'DataList', 'QrCode']);
  });
  it('use neutral wording, with no analytics or SQL terms', () => {
    for (const text of [src, content.instructions ?? '']) expect(text).not.toMatch(/sql|@result|revenue|spend|analytics|query/i);
  });
  it('ship instructions', () => {
    expect(content.instructions).toContain('Avatar');
    expect(content.instructions).toContain('QrCode');
  });
  it('name no component from another collection, which may not be in the catalog', () => {
    expect(src).not.toMatch(/DataTable/);
    expect(content.instructions).not.toMatch(/DataTable/);
  });
  it('say that only http and https links open in a new tab', () => {
    expect(src).toMatch(/An http or https link opens in a new tab/);
    expect(src).not.toMatch(/It opens in a new tab/);
  });
  it('mention Text, Image and Button as the neighbours to choose between', () => {
    for (const word of ['Text', 'Image', 'Button']) expect(content.instructions).toContain(word);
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

const list = (items: unknown = {'@path': '/facts'}): A2uiComponent => ({id: 'd', component: 'DataList', items});
const validate = (components: A2uiComponent[], model: unknown) => content.validate?.(components, model) ?? [];

describe('content.validate (DataList)', () => {
  it('flags a binding that points at nothing or at a non-array', () => {
    for (const model of [{}, {facts: 'x'}, {facts: {label: 'a', value: 'b'}}]) {
      const out = validate([list()], model);
      expect(out).toHaveLength(1);
      expect(out[0]).toContain('no array there');
    }
  });

  it('flags items missing a label or a value', () => {
    for (const facts of [[{label: 'a'}], [{value: 'b'}], ['x'], [null]]) {
      const out = validate([list()], {facts});
      expect(out).toHaveLength(1);
      expect(out[0]).toContain('label and a value');
    }
  });

  it('accepts good items, including an empty array', () => {
    expect(validate([list()], {facts: [{label: 'a', value: 1}]})).toEqual([]);
    expect(validate([list()], {facts: []})).toEqual([]);
  });

  it('ignores other components, literal items and a path that is not a string', () => {
    expect(validate([{id: 'x', component: 'Text', text: 'hi'}, list([{label: 'a', value: 'b'}])], {})).toEqual([]);
    expect(validate([list({'@path': 5}), list({'@path': ''}), list('plain')], {})).toEqual([]);
  });
});
