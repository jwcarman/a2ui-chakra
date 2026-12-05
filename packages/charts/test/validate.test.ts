import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {describe, expect, it} from 'vitest';
import {checkRules} from '@jwcarman/a2ui-chakra/testing';
import {charts} from '../src/catalog';
import type {A2uiComponent} from '@jwcarman/a2ui-chakra/catalog';

const validate = (components: A2uiComponent[], model: unknown) => charts.validate?.(components, model) ?? [];
const c = (component: string, extra: Record<string, unknown> = {}): A2uiComponent => ({
  id: 'c',
  component,
  data: {'@path': '/d'},
  ...extra,
});
const series = [{key: 'a', label: 'A'}];

type Case = {
  name: string;
  component: A2uiComponent;
  good: unknown[];
  missing: unknown[];
  text: unknown[];
  mentions: string;
};
const cases: Case[] = [
  {
    name: 'BarChart',
    component: c('BarChart', {x: 'm', series}),
    good: [{m: 'x', a: 1}],
    missing: [{m: 'x'}],
    text: [{m: 'x', a: 'n'}],
    mentions: 'a',
  },
  {
    name: 'DonutChart',
    component: c('DonutChart', {x: 'k', y: 'n'}),
    good: [{k: 'x', n: 1}],
    missing: [{n: 1}],
    text: [{k: 'x', n: 'n'}],
    mentions: 'k',
  },
  {
    name: 'LineChart',
    component: c('LineChart', {x: 'm', series}),
    good: [{m: '1', a: 1}],
    missing: [{m: '1'}],
    text: [{m: '1', a: null}],
    mentions: 'a',
  },
  {
    name: 'AreaChart',
    component: c('AreaChart', {x: 'm', series}),
    good: [{m: '1', a: 1}],
    missing: [{a: 1}],
    text: [{m: '1', a: '1'}],
    mentions: 'm',
  },
  {
    name: 'BarList',
    component: c('BarList', {x: 'k', y: 'n'}),
    good: [{k: 'x', n: 1}],
    missing: [{k: 'x', total: 1}],
    text: [{k: 'x', n: 'n'}],
    mentions: 'n',
  },
  {
    name: 'BarSegment',
    component: c('BarSegment', {x: 'k', y: 'n'}),
    good: [{k: 'x', n: 1}],
    missing: [{name: 'x', n: 1}],
    text: [{k: 'x', n: 'n'}],
    mentions: 'k',
  },
  {
    name: 'ScatterChart',
    component: c('ScatterChart', {x: 'a', y: 'b'}),
    good: [{a: 1, b: 2}],
    missing: [{a: 1}],
    text: [{a: 1, b: 'x'}],
    mentions: 'b',
  },
  {
    name: 'RadarChart',
    component: c('RadarChart', {x: 'k', series: [{key: 's', label: 'S'}]}),
    good: [{k: 'x', s: 1}],
    missing: [{k: 'x'}],
    text: [{k: 'x', s: 'n'}],
    mentions: 's',
  },
  {
    name: 'Sparkline',
    component: c('Sparkline', {y: 'n'}),
    good: [{n: 1}],
    missing: [{value: 1}],
    text: [{n: 'x'}],
    mentions: 'n',
  },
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
    expect(out[0]).toContain(`[${Object.keys(missing[0] as Record<string, unknown>).join(', ')}]`);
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
    expect(
      validate(
        [
          {id: 'x', component: 'Text', text: 'hi'},
          {id: 'y', component: 'BarChart', x: 'm', series, data: []},
        ],
        {},
      ),
    ).toEqual([]);
  });

  it('flags a percent format when every value is above 1', () => {
    const out = validate([c('BarChart', {x: 'm', series, format: 'percent'})], {
      d: [
        {m: 'a', a: 25},
        {m: 'b', a: 40},
      ],
    });
    expect(out).toEqual([expect.stringContaining('percent reads fractions; 0.25 means 25%')]);
    expect(
      validate([c('BarChart', {x: 'm', series, format: 'percent'})], {
        d: [
          {m: 'a', a: 0.25},
          {m: 'b', a: 40},
        ],
      }),
    ).toEqual([]);
    expect(validate([c('BarChart', {x: 'm', series, format: 'currency'})], {d: [{m: 'a', a: 25}]})).toEqual([]);
  });

  it('ignores a binding that is empty or not a path', () => {
    expect(validate([c('BarChart', {x: 'm', series, data: {'@path': ''}})], {})).toEqual([]);
    expect(validate([c('BarChart', {x: 'm', series, data: {path: '/d'}})], {})).toEqual([]);
    expect(validate([c('BarChart', {x: 'm', series, data: null})], {})).toEqual([]);
  });

  it('says exactly what is wrong, so the agent can fix it', () => {
    expect(validate([c('BarChart', {x: 'm', series})], {d: [{m: 'x'}]})).toEqual([
      'BarChart "c" reads /d, but its rows have fields [m] and no a (x, y and every series key must be fields)',
    ]);
    expect(validate([c('BarChart', {x: 'm', series})], {d: [{m: 'x', a: 'n'}]})).toEqual([
      'BarChart "c" reads /d, but a is not a number in every row (rows have fields [m, a]; y and every series key must hold numbers)',
    ]);
    // An empty list is a real answer (no results), so there is nothing to check yet.
    expect(validate([c('BarChart', {x: 'm', series})], {d: []})).toEqual([]);
    expect(validate([c('BarChart', {x: 'm', series})], {d: 'oops'})).toEqual([
      'BarChart "c" reads /d, but nothing was ever put there',
    ]);
    expect(validate([c('BarChart', {x: 'm', series, format: 'percent'})], {d: [{m: 'x', a: 25}]})).toEqual([
      'BarChart "c" reads /d, but format is "percent" and every value of a is above 1: percent reads fractions; 0.25 means 25%',
    ]);
  });

  it('flags a number field when a later row is not an object or holds no finite number', () => {
    expect(validate([c('BarChart', {x: 'm', series})], {d: [{m: 'x', a: 1}, 'oops']})).toEqual([
      expect.stringContaining('a is not a number in every row'),
    ]);
    expect(
      validate([c('BarChart', {x: 'm', series})], {
        d: [
          {m: 'x', a: 1},
          {m: 'y', a: Infinity},
        ],
      }),
    ).toEqual([expect.stringContaining('a is not a number in every row')]);
    expect(validate([c('BarChart', {x: 'm', series})], {d: [{m: 'x', a: 1}, null]})).toEqual([
      expect.stringContaining('a is not a number in every row'),
    ]);
  });

  it('looks for a named field no further than the first row that has it', () => {
    const later = new Proxy(
      {m: 'y', a: 2},
      {
        ownKeys: () => {
          throw new Error('read');
        },
      },
    );
    expect(validate([c('BarChart', {x: 'm', series})], {d: [{m: 'x', a: 1}, later]})).toEqual([]);
  });

  it('lists the fields of every row when a named field is in none of them', () => {
    expect(validate([c('BarChart', {x: 'm', series})], {d: ['oops', {m: 'x', b: 1}]})).toEqual([
      'BarChart "c" reads /d, but its rows have fields [m, b] and no a (x, y and every series key must be fields)',
    ]);
  });

  it('flags a number field that only later rows have when an earlier row lacks it', () => {
    expect(validate([c('BarChart', {x: 'm', series})], {d: [{m: 'x'}, {m: 'y', a: 1}]})).toEqual([
      expect.stringContaining('a is not a number in every row'),
    ]);
  });

  it('reports every named field missing when the first row is not an object', () => {
    expect(validate([c('BarChart', {x: 'm', series})], {d: ['oops']})).toEqual([
      'BarChart "c" reads /d, but its rows have fields [] and no m, a (x, y and every series key must be fields)',
    ]);
  });

  it('does not check the x of a chart other than a scatter for numbers', () => {
    expect(validate([c('BarChart', {x: 'm', series})], {d: [{m: 'Jan', a: 1}]})).toEqual([]);
    expect(validate([c('ScatterChart', {x: 'a', y: 'b'})], {d: [{a: 'Jan', b: 1}]})).toEqual([
      expect.stringContaining('a is not a number in every row'),
    ]);
  });

  it('skips malformed series entries and an empty x or y', () => {
    const odd = [{key: 'a', label: 'A'}, {label: 'no key'}, null, {key: 7}];
    expect(validate([c('BarChart', {x: 'm', series: odd})], {d: [{m: 'x', a: 1}]})).toEqual([]);
    expect(validate([c('BarList', {x: '', y: 'n'})], {d: [{n: 1}]})).toEqual([]);
    expect(validate([c('BarList', {x: 'k', y: ''})], {d: [{k: 'x'}]})).toEqual([]);
  });

  it('does not flag percent when no value is a number, or when a value is a fraction', () => {
    expect(validate([c('BarChart', {x: 'm', series, format: 'percent'})], {d: [{m: 'x', a: Number.NaN}]})).toEqual([
      expect.stringContaining('not a number'),
    ]);
    expect(validate([c('BarChart', {x: 'm', series, format: 'percent'})], {d: [{m: 'x', a: 1}]})).toEqual([]);
  });

  it("checks a scatter chart's xFormat against its x field", () => {
    const out = validate([c('ScatterChart', {x: 'a', y: 'b', xFormat: 'percent'})], {d: [{a: 30, b: 0.2}]});
    expect(out).toEqual([expect.stringContaining('every value of a is above 1')]);
  });
});

describe('charts.validate under money', () => {
  const usd = (minorUnits: number) => ({minorUnits, currency: 'USD'});
  const eur = (minorUnits: number) => ({minorUnits, currency: 'EUR'});

  it('passes money objects under money', () => {
    expect(
      validate([c('BarChart', {x: 'm', series, format: 'money'})], {
        d: [
          {m: 'x', a: usd(150)},
          {m: 'y', a: usd(-25)},
        ],
      }),
    ).toEqual([]);
    expect(validate([c('ScatterChart', {x: 'a', y: 'b', xFormat: 'money'})], {d: [{a: usd(150), b: 2}]})).toEqual([]);
    expect(validate([c('Sparkline', {y: 'n', format: 'money'})], {d: [{n: usd(1)}]})).toEqual([]);
  });

  it('reports a plain number or a malformed object under money', () => {
    const shape =
      'BarChart "c" reads /d, but a is money, which reads {"minorUnits", "currency"}; for a plain number use currency';
    expect(validate([c('BarChart', {x: 'm', series, format: 'money'})], {d: [{m: 'x', a: 150}]})).toEqual([shape]);
    expect(
      validate([c('BarChart', {x: 'm', series, format: 'money'})], {
        d: [
          {m: 'x', a: usd(1)},
          {m: 'y', a: {minorUnits: 1.5, currency: 'USD'}},
        ],
      }),
    ).toEqual([shape]);
    expect(
      validate([c('BarChart', {x: 'm', series, format: 'money'})], {
        d: [{m: 'x', a: {minorUnits: 1, currency: 'usd'}}],
      }),
    ).toEqual([shape]);
  });

  it("reports a scatter chart's x under xFormat money and its y under format money", () => {
    expect(validate([c('ScatterChart', {x: 'a', y: 'b', xFormat: 'money'})], {d: [{a: 150, b: 2}]})).toEqual([
      'ScatterChart "c" reads /d, but a is money, which reads {"minorUnits", "currency"}; for a plain number use currency',
    ]);
    expect(validate([c('ScatterChart', {x: 'a', y: 'b', format: 'money'})], {d: [{a: 150, b: usd(2)}]})).toEqual([]);
  });

  it('reports more than one currency in one chart', () => {
    const two = [
      {key: 'a', label: 'A'},
      {key: 'b', label: 'B'},
    ];
    expect(
      validate([c('BarChart', {x: 'm', series: two, format: 'money'})], {
        d: [
          {m: 'x', a: usd(1), b: eur(2)},
          {m: 'y', a: usd(3), b: usd(4)},
        ],
      }),
    ).toEqual(['BarChart "c" reads /d, but it mixes currencies USD and EUR; one chart shows one currency']);
    expect(
      validate([c('ScatterChart', {x: 'a', y: 'b', xFormat: 'money', format: 'money'})], {d: [{a: usd(1), b: eur(2)}]}),
    ).toEqual([expect.stringContaining('mixes currencies USD and EUR')]);
  });

  it('keeps reporting a field no row has, and reports nothing for no rows', () => {
    expect(validate([c('BarChart', {x: 'm', series, format: 'money'})], {d: [{m: 'x'}]})).toEqual([
      'BarChart "c" reads /d, but its rows have fields [m] and no a (x, y and every series key must be fields)',
    ]);
    expect(validate([c('BarChart', {x: 'm', series, format: 'money'})], {d: []})).toEqual([]);
  });

  it('still reports money objects under a number format as not numbers', () => {
    expect(validate([c('BarChart', {x: 'm', series, format: 'currency'})], {d: [{m: 'x', a: usd(1)}]})).toEqual([
      expect.stringContaining('a is not a number in every row'),
    ]);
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
    for (const text of [src, index, charts.instructions ?? ''])
      expect(text).not.toMatch(/ad spend|return rate|returns|spend|revenue/i);
  });
  // Every format that offers money says what currency reads, so an agent holding an amount with its own currency picks money.
  it('send an agent from currency to money wherever money is offered', () => {
    const formats = charts.apis.flatMap(api => {
      const shape = (api.schema as unknown as {shape: Record<string, {description?: string}>}).shape;
      return ['format', 'xFormat'].flatMap(k =>
        shape[k] ? [[`${api.name}.${k}`, shape[k].description] as const] : [],
      );
    });
    expect(formats).toHaveLength(10);
    for (const [at, text] of formats) {
      expect(text, at).toContain(
        "currency is a plain number in the app's currency; for an amount with its own currency, use money",
      );
      expect(text, at).toContain('{"minorUnits", "currency"}');
    }
  });
  it('offer money in every format and xFormat', () => {
    for (const api of charts.apis) {
      const shape = (
        api.schema as unknown as {shape: Record<string, {safeParse: (v: unknown) => {success: boolean}} | undefined>}
      ).shape;
      for (const k of ['format', 'xFormat'])
        if (shape[k]) expect(shape[k].safeParse('money').success, `${api.name}.${k}`).toBe(true);
    }
  });
  it('are named as the collection promises', () => {
    expect(charts.apis.map(a => a.name)).toEqual([
      'BarChart',
      'DonutChart',
      'LineChart',
      'AreaChart',
      'BarList',
      'BarSegment',
      'ScatterChart',
      'RadarChart',
      'Sparkline',
    ]);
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
      const specifiers = [...text.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)['"]([^'"]+)['"]/g)].map(
        m => m[1] ?? '',
      );
      for (const spec of specifiers) {
        expect(spec, f).not.toMatch(/^(react|react-dom|recharts|@a2ui\/react|@chakra-ui\/.*|react-icons.*)(\/.*)?$/);
        expect(spec, f).not.toMatch(/^\.\.\//);
      }
    }
  });
});
