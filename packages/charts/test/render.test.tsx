import './setup';
import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {act, cleanup, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {createChakraCatalog} from '@jwcarman/a2ui-chakra';
import {defineCatalog} from '@jwcarman/a2ui-chakra/catalog';
import {renderMessages, surface} from '@jwcarman/a2ui-chakra/testing';
import {charts} from '../src/catalog';
import {chartsUi} from '../src';

afterEach(cleanup);

const def = defineCatalog({id: 'https://example.test/charts/v1', collections: [charts]});
const catalog = createChakraCatalog(def, [chartsUi]);
const mount = (components: Parameters<typeof surface>[0], model: Record<string, unknown> = {}, theme = {}) =>
  renderMessages(surface(components, model, def.id), {catalog, theme});

const data = {'@path': '/d'};
const series = [{key: 'a', label: 'Alpha'}];
const components: Record<string, Record<string, unknown>> = {
  Chart: {kind: 'bar'},
  LineChart: {x: 'm', series},
  AreaChart: {x: 'm', series},
  Sparkline: {},
  BarList: {},
  BarSegment: {},
  ScatterChart: {x: 'a', y: 'b'},
  RadarChart: {axis: 'k', series},
};

describe.each(Object.entries(components))('%s', (name, props) => {
  const comp = {id: 'root', component: name, data, ...props};

  it('shows an aria-busy placeholder while its binding is unset, then renders', async () => {
    const {container, processor} = mount([comp]);
    expect(container.querySelector('[aria-busy]')).not.toBeNull();
    await act(async () => {
      processor.processMessages([{version: '1.0', updateDataModel: {surfaceId: 's1', path: '/d', value: [{label: 'x', value: 1, m: '2025-01', a: 1, b: 2, k: 'k'}]}}] as never);
    });
    expect(container.querySelector('[aria-busy]')).toBeNull();
  });

  it.each([['a string', 'oops'], ['an object', {a: 1}], ['malformed rows', [null, 'x', {label: 'x', value: NaN, m: '1', a: NaN, b: NaN, k: 'k'}, {}]]])(
    'renders without throwing when the data is %s',
    (_n, value) => {
      const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
      expect(() => mount([comp], {d: value})).not.toThrow();
      spy.mockRestore();
    },
  );
});

describe('view switcher', () => {
  it('Chart bar offers Bars and Table; Table shows formatted values', async () => {
    mount([{id: 'root', component: 'Chart', kind: 'bar', unit: '$', data}], {d: [{label: 'A', value: 1234}]});
    expect(screen.getByText('Bars')).toBeTruthy();
    expect(screen.queryByText('Donut')).toBeNull();
    await userEvent.click(screen.getByText('Table'));
    expect(screen.getByText('A')).toBeTruthy();
    expect(screen.getByText('$1,234')).toBeTruthy();
  });

  it('Chart donut also offers Donut', () => {
    mount([{id: 'root', component: 'Chart', kind: 'donut', data}], {d: [{label: 'A', value: 1}]});
    for (const v of ['Donut', 'Bars', 'Table']) expect(screen.getByText(v)).toBeTruthy();
  });

  it('LineChart offers Line, Area and Table; Table uses the provider currency', async () => {
    mount(
      [{id: 'root', component: 'LineChart', x: 'm', series, format: 'currency', data}],
      {d: [{m: '2025-03', a: 1234}]},
      {currency: 'GBP', locale: 'en-GB'},
    );
    for (const v of ['Line', 'Area', 'Table']) expect(screen.getByText(v)).toBeTruthy();
    await userEvent.click(screen.getByText('Table'));
    expect(screen.getByText('£1,234')).toBeTruthy();
    expect(screen.getByText('Mar 25')).toBeTruthy();
  });

  it('a normalized LineChart table uses the provider locale', async () => {
    mount(
      [{id: 'root', component: 'LineChart', x: 'm', series, normalize: true, data}],
      {d: [{m: '2025-01', a: 3}, {m: '2025-02', a: 4.5}]},
      {locale: 'de-DE'},
    );
    await userEvent.click(screen.getByText('Table'));
    expect(screen.getByText('150,0')).toBeTruthy();
  });

  it('a stacked AreaChart does not offer Line', () => {
    mount([{id: 'root', component: 'AreaChart', x: 'm', series, stacked: true, data}], {d: [{m: '1', a: 1}]});
    expect(screen.queryByText('Line')).toBeNull();
    expect(screen.getByText('Table')).toBeTruthy();
  });
});

describe('chartsUi', () => {
  it('has an implementation for every API and vice versa', () => {
    expect(chartsUi.name).toBe(charts.name);
    expect(chartsUi.implementations.map(i => i.name).sort()).toEqual(charts.apis.map(a => a.name).sort());
  });
});

describe('samples', () => {
  const dir = join(import.meta.dirname, '../samples');
  const files = readdirSync(dir).filter(f => f.endsWith('.json')).sort();
  it('has one sample file per component', () => {
    expect(files.map(f => f.replace(/\.json$/, ''))).toEqual(charts.apis.map(a => a.name).sort());
  });
  const cases = files.flatMap(f => (JSON.parse(readFileSync(join(dir, f), 'utf8')) as {title: string; messages: unknown[]}[]).map(s => [`${f} / ${s.title}`, s.messages] as const));
  it.each(cases)('%s renders', async (_n, messages) => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => renderMessages(messages, {catalog})).not.toThrow();
    await act(async () => {});
    expect(spy.mock.calls).toEqual([]);
    spy.mockRestore();
  });
});

describe('theme use', () => {
  const src = (f: string) => readFileSync(join(import.meta.dirname, '../src', f), 'utf8');
  const files = readdirSync(join(import.meta.dirname, '../src')).filter(f => /\.tsx?$/.test(f));

  it('hard-codes no color palette fallback and no pixel font size', () => {
    for (const f of files) {
      expect(src(f), f).not.toMatch(/\b(blue|green|red)\.solid\b/);
      expect(src(f), f).not.toMatch(/fontSize:\s*\d/);
    }
  });
});
