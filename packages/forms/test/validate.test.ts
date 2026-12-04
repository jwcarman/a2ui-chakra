import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {describe, expect, it} from 'vitest';
import {forms} from '../src/catalog';

const src = readFileSync(join(import.meta.dirname, '../src/catalog/apis.ts'), 'utf8');
const schemaOf = (name: string) => forms.apis.find(a => a.name === name)!.schema;

describe('apis', () => {
  it('are named Switch, Select, NumberInput, PinInput, SegmentedControl, RatingGroup, TagsInput and Fieldset', () => {
    expect(forms.apis.map(a => a.name)).toEqual(['Switch', 'Select', 'NumberInput', 'PinInput', 'SegmentedControl', 'RatingGroup', 'TagsInput', 'Fieldset']);
  });
  it('use neutral wording, with no analytics or SQL terms', () => {
    for (const text of [src, forms.instructions ?? '']) expect(text).not.toMatch(/sql|@result|revenue|spend|analytics|query/i);
  });
  it('ship instructions that name the basic inputs to prefer', () => {
    for (const word of ['Switch', 'Fieldset', 'TextField', 'CheckBox', 'ChoicePicker', 'Slider']) expect(forms.instructions).toContain(word);
  });
  it('say in each overlapping description which basic input to use instead', () => {
    expect(src).toMatch(/use CheckBox for/);
    expect(src).toMatch(/use ChoicePicker for a short list/);
    expect(src).toMatch(/use Slider for a rough amount/);
    expect(src).toMatch(/use TextField for anything else/);
  });
  it('take checks and accessibility on every input, not on Fieldset', () => {
    for (const api of forms.apis) {
      const parsed = api.schema.safeParse({label: 'x', value: 'y', checks: [{condition: true}], accessibility: {label: 'z'}});
      const keys = parsed.success ? [] : parsed.error.issues.flatMap(i => ('keys' in i ? (i.keys as string[]) : []));
      if (api.name === 'Fieldset') expect(keys).toEqual(expect.arrayContaining(['checks', 'accessibility']));
      else expect(keys).not.toContain('checks');
    }
  });
  it('limit PinInput to 4..8 characters, SegmentedControl to 2..5 options and RatingGroup to 1..10 stars', () => {
    const opts = (n: number) => Array.from({length: n}, (_, i) => ({label: `L${i}`, value: `v${i}`}));
    expect(schemaOf('PinInput').safeParse({label: 'Code', value: '', length: 3}).success).toBe(false);
    expect(schemaOf('PinInput').safeParse({label: 'Code', value: '', length: 8}).success).toBe(true);
    expect(schemaOf('SegmentedControl').safeParse({label: 'View', options: opts(1), value: ''}).success).toBe(false);
    expect(schemaOf('SegmentedControl').safeParse({label: 'View', options: opts(5), value: ''}).success).toBe(true);
    expect(schemaOf('SegmentedControl').safeParse({label: 'View', options: opts(6), value: ''}).success).toBe(false);
    expect(schemaOf('RatingGroup').safeParse({label: 'Rate', value: 0, count: 11}).success).toBe(false);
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
