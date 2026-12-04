import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {describe, expect, it} from 'vitest';
import {charts} from '../src/catalog';
import type {A2uiComponent} from '@jwcarman/a2ui-chakra/catalog';

const validate = (components: A2uiComponent[], model: unknown) => charts.validate?.(components, model) ?? [];
const c = (component: string, extra: Record<string, unknown> = {}): A2uiComponent => ({id: 'c', component, data: {'@path': '/d'}, ...extra});

type Case = {name: string; component: A2uiComponent; good: unknown[]; bad: unknown[]; mentions?: string};
const labelValue: Pick<Case, 'good' | 'bad'> = {good: [{label: 'a', value: 1}], bad: [{name: 'a', total: 1}]};
const cases: Case[] = [
  {name: 'Chart', component: c('Chart', {kind: 'bar'}), ...labelValue},
  {name: 'Chart (non-numeric value)', component: c('Chart', {kind: 'bar'}), good: labelValue.good, bad: [{label: 'a', value: 'x'}]},
  {name: 'BarList', component: c('BarList'), ...labelValue},
  {name: 'BarSegment', component: c('BarSegment'), ...labelValue},
  {name: 'LineChart', component: c('LineChart', {x: 'm', series: [{key: 'a', label: 'A'}]}), good: [{m: '1', a: 1}], bad: [{m: '1'}], mentions: 'a'},
  {name: 'AreaChart', component: c('AreaChart', {x: 'm', series: [{key: 'a', label: 'A'}]}), good: [{m: '1', a: 1}], bad: [{a: 1}], mentions: 'm'},
  {name: 'Sparkline', component: c('Sparkline'), good: [{value: 1}], bad: [{other: 1}]},
  {name: 'Sparkline (custom y)', component: c('Sparkline', {y: 'n'}), good: [{n: 1}], bad: [{value: 1}], mentions: 'n'},
  {name: 'ScatterChart', component: c('ScatterChart', {x: 'a', y: 'b'}), good: [{a: 1, b: 2}], bad: [{a: 1, b: 'x'}]},
  {name: 'RadarChart', component: c('RadarChart', {axis: 'k', series: [{key: 's', label: 'S'}]}), good: [{k: 'x', s: 1}], bad: [{k: 'x'}], mentions: 's'},
];

describe.each(cases)('charts.validate: $name', ({component, good, bad, mentions}) => {
  it('passes good rows', () => {
    expect(validate([component], {d: good})).toEqual([]);
  });
  it('flags bad rows', () => {
    const out = validate([component], {d: bad});
    expect(out).toHaveLength(1);
    if (mentions) expect(out[0]).toContain(mentions);
    expect(out[0]).not.toMatch(/sql|@result/i);
  });
  it('flags a binding that points at nothing', () => {
    const out = validate([component], {});
    expect(out).toHaveLength(1);
    expect(out[0]).toContain('nothing was ever put there');
  });
});

describe('charts.validate', () => {
  it('ignores other components and literal data', () => {
    expect(validate([{id: 'x', component: 'Text', text: 'hi'}, {id: 'y', component: 'Chart', kind: 'bar', data: []}], {})).toEqual([]);
  });
});

describe('apis', () => {
  const src = readFileSync(join(import.meta.dirname, '../src/catalog/apis.ts'), 'utf8');
  it('mention no SQL or @result in descriptions or instructions', () => {
    expect(src).not.toMatch(/sql|@result/i);
    expect(charts.instructions ?? '').not.toMatch(/sql|@result/i);
  });
  it('use neutral examples, not analytics wording', () => {
    const index = readFileSync(join(import.meta.dirname, '../src/catalog/index.ts'), 'utf8');
    for (const text of [src, index, charts.instructions ?? '']) expect(text).not.toMatch(/ad spend|return rate|returns|spend/i);
  });
  it('are named as the collection promises', () => {
    expect(charts.apis.map(a => a.name)).toEqual(['Chart', 'LineChart', 'AreaChart', 'Sparkline', 'BarList', 'BarSegment', 'ScatterChart', 'RadarChart']);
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
