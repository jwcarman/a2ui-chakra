import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {describe, expect, it} from 'vitest';
import {checkRules} from '@jwcarman/a2ui-chakra/testing';
import {charts} from '../src/catalog';
import type {A2uiComponent} from '@jwcarman/a2ui-chakra/catalog';

const validate = (components: A2uiComponent[], model: unknown) => charts.validate?.(components, model) ?? [];
const c = (component: string, extra: Record<string, unknown> = {}): A2uiComponent => ({id: 'c', component, data: {'@path': '/d'}, ...extra});
const series = [{key: 'a', label: 'A'}];

type Case = {name: string; component: A2uiComponent; good: unknown[]; missing: unknown[]; text: unknown[]; mentions: string};
const cases: Case[] = [
  {name: 'BarChart', component: c('BarChart', {x: 'm', series}), good: [{m: 'x', a: 1}], missing: [{m: 'x'}], text: [{m: 'x', a: 'n'}], mentions: 'a'},
  {name: 'DonutChart', component: c('DonutChart', {x: 'k', y: 'n'}), good: [{k: 'x', n: 1}], missing: [{n: 1}], text: [{k: 'x', n: 'n'}], mentions: 'k'},
  {name: 'LineChart', component: c('LineChart', {x: 'm', series}), good: [{m: '1', a: 1}], missing: [{m: '1'}], text: [{m: '1', a: null}], mentions: 'a'},
  {name: 'AreaChart', component: c('AreaChart', {x: 'm', series}), good: [{m: '1', a: 1}], missing: [{a: 1}], text: [{m: '1', a: '1'}], mentions: 'm'},
  {name: 'BarList', component: c('BarList', {x: 'k', y: 'n'}), good: [{k: 'x', n: 1}], missing: [{k: 'x', total: 1}], text: [{k: 'x', n: 'n'}], mentions: 'n'},
  {name: 'BarSegment', component: c('BarSegment', {x: 'k', y: 'n'}), good: [{k: 'x', n: 1}], missing: [{name: 'x', n: 1}], text: [{k: 'x', n: 'n'}], mentions: 'k'},
  {name: 'ScatterChart', component: c('ScatterChart', {x: 'a', y: 'b'}), good: [{a: 1, b: 2}], missing: [{a: 1}], text: [{a: 1, b: 'x'}], mentions: 'b'},
  {name: 'RadarChart', component: c('RadarChart', {x: 'k', series: [{key: 's', label: 'S'}]}), good: [{k: 'x', s: 1}], missing: [{k: 'x'}], text: [{k: 'x', s: 'n'}], mentions: 's'},
  {name: 'Sparkline', component: c('Sparkline', {y: 'n'}), good: [{n: 1}], missing: [{value: 1}], text: [{n: 'x'}], mentions: 'n'},
];

describe.each(cases)('charts.validate: $name', ({component, good, missing, text, mentions}) => {
  it('passes good rows', () => {
    expect(validate([component], {d: good})).toEqual([]);
  });
  it('names the missing field and the fields that exist', () => {
    const out = validate([component], {d: missing});
    expect(out).toHaveLength(1);
    expect(out[0]).toContain(`reads /d`);
    expect(out[0]).toContain(`and no ${mentions}`);
    expect(out[0]).toContain(`[${Object.keys((missing[0] as Record<string, unknown>)).join(', ')}]`);
    expect(out[0]).not.toMatch(/sql|@result/i);
  });
  it('flags a field that is not a number', () => {
    const out = validate([component], {d: text});
    expect(out).toHaveLength(1);
    expect(out[0]).toContain('not a number');
    expect(out[0]).toContain(mentions);
  });
  it('flags a binding that points at nothing', () => {
    const out = validate([component], {});
    expect(out).toEqual([expect.stringContaining('nothing was ever put there')]);
  });
});

describe('charts.validate', () => {
  it('ignores other components and literal data', () => {
    expect(validate([{id: 'x', component: 'Text', text: 'hi'}, {id: 'y', component: 'BarChart', x: 'm', series, data: []}], {})).toEqual([]);
  });

  it('flags a percent format when every value is above 1', () => {
    const out = validate([c('BarChart', {x: 'm', series, format: 'percent'})], {d: [{m: 'a', a: 25}, {m: 'b', a: 40}]});
    expect(out).toEqual([expect.stringContaining('percent reads fractions; 0.25 means 25%')]);
    expect(validate([c('BarChart', {x: 'm', series, format: 'percent'})], {d: [{m: 'a', a: 0.25}, {m: 'b', a: 40}]})).toEqual([]);
    expect(validate([c('BarChart', {x: 'm', series, format: 'currency'})], {d: [{m: 'a', a: 25}]})).toEqual([]);
  });

  it('checks a scatter chart\'s xFormat against its x field', () => {
    const out = validate([c('ScatterChart', {x: 'a', y: 'b', xFormat: 'percent'})], {d: [{a: 30, b: 0.2}]});
    expect(out).toEqual([expect.stringContaining('every value of a is above 1')]);
  });
});

describe('apis', () => {
  const src = readFileSync(join(import.meta.dirname, '../src/catalog/apis.ts'), 'utf8');
  it('pass the catalog rules, with every chart naming its fields', () => {
    expect(checkRules(charts.apis, {charts: true})).toEqual([]);
  });
  it('mention no SQL or analytics wording in descriptions or instructions', () => {
    for (const text of [src, charts.instructions ?? '']) expect(text).not.toMatch(/sql|@result|analytics|query/i);
  });
  it('use neutral examples, not analytics wording', () => {
    const index = readFileSync(join(import.meta.dirname, '../src/catalog/index.ts'), 'utf8');
    for (const text of [src, index, charts.instructions ?? '']) expect(text).not.toMatch(/ad spend|return rate|returns|spend|revenue/i);
  });
  it('are named as the collection promises', () => {
    expect(charts.apis.map(a => a.name)).toEqual(['BarChart', 'DonutChart', 'LineChart', 'AreaChart', 'BarList', 'BarSegment', 'ScatterChart', 'RadarChart', 'Sparkline']);
  });
  it('schemas carry neither component nor id', () => {
    for (const api of charts.apis) {
      const shape = (api.schema as unknown as {shape: Record<string, unknown>}).shape;
      expect(Object.keys(shape)).not.toContain('component');
      expect(Object.keys(shape)).not.toContain('id');
    }
  });
});

describe('catalog entry is React-free', () => {
  it('imports no react, chakra or recharts module anywhere under src/catalog', () => {
    const dir = join(import.meta.dirname, '../src/catalog');
    const files = readdirSync(dir, {recursive: true, encoding: 'utf8'}).filter(f => /\.tsx?$/.test(f));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      const text = readFileSync(join(dir, f), 'utf8');
      const specifiers = [...text.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)['"]([^'"]+)['"]/g)].map(m => m[1] ?? '');
      for (const spec of specifiers) {
        expect(spec, f).not.toMatch(/^(react|react-dom|recharts|@a2ui\/react|@chakra-ui\/.*|react-icons.*)(\/.*)?$/);
        expect(spec, f).not.toMatch(/^\.\.\//);
      }
    }
  });
});
