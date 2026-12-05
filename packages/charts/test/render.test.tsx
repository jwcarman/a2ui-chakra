import './setup';
import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {act, cleanup, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {createChakraCatalog} from '@jwcarman/a2ui-chakra';
import {defineChakraCatalog} from '@jwcarman/a2ui-chakra/catalog';
import {renderMessages, surface} from '@jwcarman/a2ui-chakra/testing';
import {charts} from '../src/catalog';
import {chartsUi} from '../src';

afterEach(cleanup);

const def = defineChakraCatalog({id: 'https://example.test/charts/v1', extensions: [charts]});
const catalog = createChakraCatalog(def, [chartsUi]);
const mount = (components: Parameters<typeof surface>[0], model: Record<string, unknown> = {}, theme = {}) =>
  renderMessages(surface(components, model, def.id), {catalog, theme});

const data = {'@path': '/d'};
const series = [{key: 'a', label: 'Alpha'}];
const components: Record<string, Record<string, unknown>> = {
  BarChart: {x: 'm', series},
  DonutChart: {x: 'm', y: 'a'},
  LineChart: {x: 'm', series},
  AreaChart: {x: 'm', series},
  Sparkline: {y: 'a'},
  BarList: {x: 'm', y: 'a'},
  BarSegment: {x: 'm', y: 'a'},
  ScatterChart: {x: 'a', y: 'b'},
  RadarChart: {x: 'm', series},
};

describe.each(Object.entries(components))('%s', (name, props) => {
  const comp = {id: 'root', component: name, data, ...props};

  it('shows an aria-busy placeholder while its binding is unset, then renders', async () => {
    const {container, processor} = mount([comp]);
    expect(container.querySelector('[aria-busy]')).not.toBeNull();
    await act(async () => {
      processor.processMessages([
        {version: '1.0', updateDataModel: {surfaceId: 's1', path: '/d', value: [{m: '2025-01', a: 1, b: 2}]}},
      ] as never);
    });
    expect(container.querySelector('[aria-busy]')).toBeNull();
  });

  // No rows is a real answer, not a loading chart: it says so instead of drawing empty axes, and has no table to switch to.
  it('says there is nothing to show when its rows are empty', () => {
    mount([comp], {d: []});
    expect(screen.getByText('No data yet')).toBeTruthy();
    expect(screen.queryByRole('radiogroup', {name: 'View as'})).toBeNull();
    expect(document.querySelector('.recharts-wrapper')).toBeNull();
  });

  it("shows its emptyText, or the provider's noData message, in place of the default", () => {
    mount([{...comp, emptyText: 'No deals closed yet'}], {d: []});
    expect(screen.getByText('No deals closed yet')).toBeTruthy();
    cleanup();
    mount([comp], {d: []}, {messages: {noData: 'Rien'}});
    expect(screen.getByText('Rien')).toBeTruthy();
  });

  it.each([
    ['a string', 'oops'],
    ['an object', {a: 1}],
    ['malformed rows', [null, 'x', {m: '1', a: NaN, b: NaN}, {}]],
  ])('renders without throwing when the data is %s', (_n, value) => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => mount([comp], {d: value})).not.toThrow();
    spy.mockRestore();
  });

  it('reads whatever field names it is given, with a Chart/Table toggle on top', async () => {
    mount(
      [
        {
          ...comp,
          title: 'Orders',
          description: 'By week',
          format: 'currency',
          ...(name === 'Sparkline' ? {x: 'w'} : {}),
          ...renamed(name),
        },
      ],
      {
        d: [
          {w: 'Mon', sales: 1234, items: 3},
          {w: 'Tue', sales: 2345, items: 5},
        ],
      },
    );
    expect(screen.getByText('Orders')).toBeTruthy();
    expect(screen.getByText('By week')).toBeTruthy();
    expect(screen.getByText('Chart')).toBeTruthy();
    await userEvent.click(screen.getByText('Table'));
    expect(screen.getByRole('table')).toBeTruthy();
  });
});

/** The same chart pointed at differently named fields. */
function renamed(name: string): Record<string, unknown> {
  const s = [{key: 'sales', label: 'Sales'}];
  switch (name) {
    case 'BarChart':
    case 'LineChart':
    case 'AreaChart':
    case 'RadarChart':
      return {x: 'w', series: s};
    case 'ScatterChart':
      return {x: 'items', y: 'sales'};
    default:
      return {x: 'w', y: 'sales'};
  }
}

describe('Chart/Table toggle', () => {
  it('switches to a table of formatted cells and back', async () => {
    const {container} = mount(
      [
        {
          id: 'root',
          component: 'BarChart',
          x: 'w',
          series: [
            {key: 'sales', label: 'Sales'},
            {key: 'share', label: 'Share'},
          ],
          data,
        },
      ],
      {d: [{w: 'Mon', sales: 1234, share: 0.25}]},
    );
    expect(screen.queryByRole('table')).toBeNull();
    await userEvent.click(screen.getByText('Table'));
    expect(screen.getByText('Mon')).toBeTruthy();
    expect(screen.getByText('1,234')).toBeTruthy();
    expect(screen.getByText('0.25')).toBeTruthy();
    expect(container.querySelector('.recharts-wrapper')).toBeNull();
    await userEvent.click(screen.getByText('Chart'));
    expect(screen.queryByRole('table')).toBeNull();
    expect(container.querySelector('.recharts-responsive-container, .recharts-wrapper, svg')).not.toBeNull();
  });

  it('formats table cells with the chart format and the provider currency', async () => {
    mount(
      [{id: 'root', component: 'LineChart', x: 'm', series, format: 'currency', data}],
      {d: [{m: '2025-03', a: 1234}]},
      {currency: 'GBP', locale: 'en-GB'},
    );
    await userEvent.click(screen.getByText('Table'));
    expect(screen.getByText('£1,234')).toBeTruthy();
    expect(screen.getByText('Mar 25')).toBeTruthy();
    expect(screen.getByText('M')).toBeTruthy();
    expect(screen.getByText('Alpha')).toBeTruthy();
  });

  it('shows percent cells as percentages', async () => {
    mount([{id: 'root', component: 'DonutChart', x: 'k', y: 'n', format: 'percent', data}], {
      d: [{k: 'Open', n: 0.25}],
    });
    await userEvent.click(screen.getByText('Table'));
    expect(screen.getAllByText('25%').length).toBeGreaterThan(0);
  });

  it('a normalized LineChart table still shows the real values', async () => {
    mount([{id: 'root', component: 'LineChart', x: 'm', series, normalize: true, data}], {
      d: [
        {m: '2025-01', a: 3},
        {m: '2025-02', a: 4.5},
      ],
    });
    await userEvent.click(screen.getByText('Table'));
    expect(screen.getByText('4.5')).toBeTruthy();
  });

  it('a ScatterChart table has the point name, x with xFormat, and y with format', async () => {
    mount(
      [
        {
          id: 'root',
          component: 'ScatterChart',
          x: 'share',
          y: 'cost',
          pointLabel: 'name',
          xFormat: 'percent',
          format: 'currency',
          data,
        },
      ],
      {d: [{name: 'Store 1', share: 0.4, cost: 1500}]},
    );
    await userEvent.click(screen.getByText('Table'));
    expect(screen.getByText('Store 1')).toBeTruthy();
    expect(screen.getByText('40%')).toBeTruthy();
    expect(screen.getByText('$1,500')).toBeTruthy();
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
  const files = readdirSync(dir)
    .filter(f => f.endsWith('.json'))
    .sort();
  it('has one sample file per component', () => {
    expect(files.map(f => f.replace(/\.json$/, ''))).toEqual(charts.apis.map(a => a.name).sort());
  });
  const cases = files.flatMap(f =>
    (JSON.parse(readFileSync(join(dir, f), 'utf8')) as {title: string; messages: unknown[]}[]).map(
      s => [`${f} / ${s.title}`, s.messages] as const,
    ),
  );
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
