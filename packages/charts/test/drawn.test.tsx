import './setup';
import {afterAll, afterEach, beforeAll, describe, expect, it} from 'vitest';
import {act, cleanup, fireEvent} from '@testing-library/react';
import {createA2uiSystem, createChakraCatalog} from '@jwcarman/a2ui-chakra';
import {defineChakraCatalog} from '@jwcarman/a2ui-chakra/catalog';
import {renderMessages, surface} from '@jwcarman/a2ui-chakra/testing';
import {charts} from '../src/catalog';
import {chartsUi} from '../src';

// jsdom has no layout, so Recharts measures every container as 0×0 and draws nothing. Give elements a size so the
// bars, slices and points (and their tooltips) actually render.
const size = {clientWidth: 600, clientHeight: 400};
const saved = new Map<string, PropertyDescriptor | undefined>();
beforeAll(() => {
  for (const [prop, value] of Object.entries(size)) {
    saved.set(prop, Object.getOwnPropertyDescriptor(HTMLElement.prototype, prop));
    Object.defineProperty(HTMLElement.prototype, prop, {configurable: true, get: () => value});
  }
});
afterAll(() => {
  for (const [prop, descriptor] of saved) {
    if (descriptor) Object.defineProperty(HTMLElement.prototype, prop, descriptor);
  }
});
afterEach(cleanup);

const def = defineChakraCatalog({id: 'https://example.test/charts/v1', extensions: [charts]});
const catalog = createChakraCatalog(def, [chartsUi]);
type Theme = NonNullable<Parameters<typeof renderMessages>[1]>['theme'];
const mount = (
  component: {component: string} & Record<string, unknown>,
  model: Record<string, unknown>,
  theme?: Theme,
) => renderMessages(surface([{id: 'root', ...component}], model, def.id), {catalog, theme});
/** Every CSS rule Chakra has inserted so far, as one string. */
const css = () =>
  [...document.styleSheets].flatMap(sheet => [...sheet.cssRules].map(rule => rule.cssText)).join('\n') +
  [...document.querySelectorAll('style')].map(el => el.textContent ?? '').join('\n');
const settle = () =>
  act(async () => {
    await new Promise(r => setTimeout(r, 20));
  });

const rows = [
  {region: 'North', sales: 4200},
  {region: 'South', sales: 3100},
  {region: 'East', sales: 2600},
];

describe('drawn charts', () => {
  it('tints BarList bars from any chart color token, not only *.solid ones', async () => {
    // An app names its colors however it likes (a2ui-agent uses series.spruce); the bar is that color at 25% opacity.
    const system = createA2uiSystem({theme: {semanticTokens: {colors: {series: {spruce: {value: '#2A6F5C'}}}}}});
    const {container} = mount(
      {component: 'BarList', x: 'region', y: 'sales', data: {'@path': '/d'}},
      {d: rows},
      {system, chartColors: ['series.spruce']},
    );
    await settle();
    expect(container.querySelectorAll('[style*="--bar-width"]')).toHaveLength(3);
    expect(css()).toContain('color-mix(in srgb, var(--chakra-colors-series-spruce) 25%, transparent)');
  });

  it('colors each donut slice from its row', async () => {
    const {container} = mount({component: 'DonutChart', x: 'region', y: 'sales', data: {'@path': '/d'}}, {d: rows});
    await settle();
    const fills = [...container.querySelectorAll('.recharts-pie-sector path')].map(p => p.getAttribute('fill'));
    expect(fills).toHaveLength(3);
    expect(new Set(fills).size).toBe(3);
  });

  it('draws one bar per row in a single color, with value labels', async () => {
    const {container} = mount(
      {
        component: 'BarChart',
        x: 'region',
        series: [{key: 'sales', label: 'Sales'}],
        format: 'currency',
        data: {'@path': '/d'},
      },
      {d: rows},
    );
    await settle();
    const fills = [...container.querySelectorAll('.recharts-bar-rectangle path')].map(p => p.getAttribute('fill'));
    expect(fills).toHaveLength(3);
    expect(new Set(fills).size).toBe(1);
    expect(container.textContent).toContain('$4,200');
  });

  it('draws a bar per series for each row, stacked or not, in either orientation', async () => {
    const two = [
      {key: 'sales', label: 'Sales'},
      {key: 'cost', label: 'Cost'},
    ];
    const model = {d: rows.map(r => ({...r, cost: r.sales / 2}))};
    for (const extra of [{}, {stacked: true}, {orientation: 'horizontal'}]) {
      const {container, unmount} = mount(
        {component: 'BarChart', x: 'region', series: two, data: {'@path': '/d'}, ...extra},
        model,
      );
      await settle();
      expect(container.querySelectorAll('.recharts-bar-rectangle path')).toHaveLength(6);
      unmount();
    }
  });

  /** Moves the mouse over the chart until Recharts shows its tooltip, and returns the tooltip's text. */
  const hover = async (container: HTMLElement, target = '.recharts-wrapper') => {
    const wrapper = container.querySelector<HTMLElement>('.recharts-wrapper');
    const el = container.querySelector<HTMLElement>(target);
    expect(wrapper).not.toBeNull();
    expect(el).not.toBeNull();
    // jsdom has no layout: give the wrapper a box so Recharts can map the pointer to a category.
    wrapper!.getBoundingClientRect = () =>
      ({x: 0, y: 0, left: 0, top: 0, right: 600, bottom: 400, width: 600, height: 400, toJSON: () => ({})}) as DOMRect;
    for (let i = 0; i < 5; i++) {
      await act(async () => {
        fireEvent.mouseEnter(el!, {clientX: 300 + i, clientY: 150});
        fireEvent.mouseOver(el!, {clientX: 300 + i, clientY: 150});
        fireEvent.mouseMove(el!, {clientX: 300 + i, clientY: 150});
        await new Promise(r => setTimeout(r, 40));
      });
    }
    return container.querySelector('.recharts-tooltip-wrapper')?.textContent ?? '';
  };

  const rates = [
    {month: '2025-01', rate: 0.087},
    {month: '2025-02', rate: 0.091},
    {month: '2025-03', rate: 0.095},
  ];

  it('formats a LineChart tooltip with the chart format, as on the axis', async () => {
    const {container} = mount(
      {
        component: 'LineChart',
        x: 'month',
        series: [{key: 'rate', label: 'Return rate'}],
        format: 'percent',
        data: {'@path': '/d'},
      },
      {d: rates},
    );
    await settle();
    const tip = await hover(container);
    expect(tip).toMatch(/Return rate\s*9(\.\d)?%/);
    expect(tip).not.toContain('0.0');
  });

  it('shows the real value, not the index, in a normalized LineChart tooltip', async () => {
    const {container} = mount(
      {
        component: 'LineChart',
        x: 'month',
        series: [{key: 'rate', label: 'Return rate'}],
        format: 'percent',
        normalize: true,
        data: {'@path': '/d'},
      },
      {d: rates},
    );
    await settle();
    const tip = await hover(container);
    expect(tip).toMatch(/Return rate\s*9(\.\d)?%/);
    expect(tip).not.toContain('105');
  });

  it('formats AreaChart, BarChart and RadarChart tooltips with the chart format', async () => {
    const money = [
      {region: 'North', sales: 4200},
      {region: 'South', sales: 3100},
      {region: 'East', sales: 2600},
      {region: 'West', sales: 1900},
    ];
    for (const component of ['AreaChart', 'BarChart', 'RadarChart']) {
      const {container, unmount} = mount(
        {component, x: 'region', series: [{key: 'sales', label: 'Sales'}], format: 'currency', data: {'@path': '/d'}},
        {d: money},
      );
      await settle();
      const tip = await hover(container);
      expect(tip, component).toMatch(/Sales\s*\$\d,\d{3}/);
      unmount();
    }
  });

  it('formats a DonutChart slice tooltip with the chart format', async () => {
    const {container} = mount(
      {component: 'DonutChart', x: 'region', y: 'sales', format: 'currency', data: {'@path': '/d'}},
      {d: rows},
    );
    await settle();
    const tip = await hover(container, '.recharts-pie-sector');
    expect(tip).toMatch(/\$\d,\d{3}/);
  });

  it('shows a scatter point tooltip with its name and both values', async () => {
    const {container} = mount(
      {component: 'ScatterChart', x: 'a', y: 'b', pointLabel: 'name', data: {'@path': '/d'}},
      {
        d: [
          {name: 'Store 1', a: 120, b: 7},
          {name: 'Store 2', a: 80, b: 3},
        ],
      },
    );
    await settle();
    const point = container.querySelector('.recharts-scatter-symbol');
    expect(point).not.toBeNull();
    await act(async () => {
      fireEvent.mouseEnter(point!);
      fireEvent.mouseOver(point!);
    });
    await settle();
    expect(container.textContent).toContain('Store 1');
    expect(container.textContent).toContain('a: 120');
  });

  // Recharts 3's Legend sorts its items by name unless told not to; the legend must follow the order of series, which
  // is the order of the bars and colours (#7).
  it.each(['BarChart', 'AreaChart', 'LineChart', 'RadarChart'])(
    '%s lists its legend in series order',
    async component => {
      const {container} = mount(
        {
          component,
          x: 'month',
          data: {'@path': '/d'},
          series: [
            {key: 'won', label: 'Won'},
            {key: 'lost', label: 'Lost'},
          ],
        },
        {
          d: [
            {month: 'Jan', won: 3, lost: 1},
            {month: 'Feb', won: 4, lost: 2},
          ],
        },
      );
      await settle();
      const legend = container.querySelector('.recharts-legend-wrapper');
      expect(legend).not.toBeNull();
      const text = legend?.textContent ?? '';
      expect(text.indexOf('Won')).toBeGreaterThanOrEqual(0);
      expect(text.indexOf('Won')).toBeLessThan(text.indexOf('Lost'));
    },
  );

  // The value axis takes round steps: no repeated labels under integer, no odd decimal steps (#6).
  const yTicks = (container: HTMLElement) =>
    [...container.querySelectorAll('.recharts-yAxis-tick-labels .recharts-cartesian-axis-tick-value')].map(
      t => t.textContent,
    );

  it('labels an integer value axis 0, 1 when the tallest bar is 1', async () => {
    const {container} = mount(
      {
        component: 'BarChart',
        x: 'week',
        format: 'integer',
        data: {'@path': '/d'},
        series: [{key: 'jobs', label: 'Jobs'}],
      },
      {
        d: [
          {week: 'W1', jobs: 1},
          {week: 'W2', jobs: 0},
        ],
      },
    );
    await settle();
    expect(yTicks(container)).toEqual(['0', '1']);
  });

  it.each(['BarChart', 'AreaChart'])('%s steps a small decimal axis by 0.5', async component => {
    const {container} = mount(
      {component, x: 'day', format: 'decimal', data: {'@path': '/d'}, series: [{key: 'hours', label: 'Hours'}]},
      {
        d: [
          {day: 'Mon', hours: 1.2},
          {day: 'Tue', hours: 2.1},
        ],
      },
    );
    await settle();
    expect(yTicks(container)).toEqual(['0', '0.5', '1', '1.5', '2', '2.5']);
  });

  it('runs a stacked axis to the tallest row total', async () => {
    const {container} = mount(
      {
        component: 'BarChart',
        x: 'week',
        format: 'integer',
        stacked: true,
        data: {'@path': '/d'},
        series: [
          {key: 'a', label: 'A'},
          {key: 'b', label: 'B'},
        ],
      },
      {
        d: [
          {week: 'W1', a: 3, b: 4},
          {week: 'W2', a: 1, b: 1},
        ],
      },
    );
    await settle();
    expect(yTicks(container)).toEqual(['0', '2', '4', '6', '8']);
  });

  it('keeps a line axis off zero, on round steps', async () => {
    const {container} = mount(
      {
        component: 'LineChart',
        x: 'day',
        format: 'integer',
        data: {'@path': '/d'},
        series: [{key: 'temp', label: 'Temp'}],
      },
      {
        d: [
          {day: 'Mon', temp: 96},
          {day: 'Tue', temp: 104},
        ],
      },
    );
    await settle();
    expect(yTicks(container)).toEqual(['96', '98', '100', '102', '104']);
  });

  // A series may name a tone, so a chart says what its colours mean: won green, lost red. Series without one take the
  // theme's chart colours in order.
  it.each(['BarChart', 'AreaChart', 'LineChart', 'RadarChart'])('%s colours a series by its tone', async component => {
    const {container} = mount(
      {
        component,
        x: 'month',
        data: {'@path': '/d'},
        series: [
          {key: 'won', label: 'Won', tone: 'success'},
          {key: 'lost', label: 'Lost', tone: 'error'},
          {key: 'open', label: 'Open'},
        ],
      },
      {
        d: [
          {month: 'Jan', won: 3, lost: 1, open: 2},
          {month: 'Feb', won: 4, lost: 2, open: 1},
        ],
      },
    );
    await settle();
    const html = container.innerHTML;
    expect(html).toContain('var(--chakra-colors-green-solid)');
    expect(html).toContain('var(--chakra-colors-red-solid)');
  });

  // The default colours are a fixed list, the same in every app: a palette's own solid can be near-black (gray), so it
  // never leads. Tones carry meaning; an app that wants its palette first passes chartColors.
  it('draws the first untoned series in blue, whatever the palette', async () => {
    const {container} = mount(
      {component: 'BarChart', x: 'month', data: {'@path': '/d'}, series: [{key: 'won', label: 'Won'}]},
      {d: [{month: 'Jan', won: 3}]},
    );
    await settle();
    expect(container.innerHTML).toContain('var(--chakra-colors-blue-solid)');
    expect(container.innerHTML).not.toContain('color-palette');
  });

  // Recharts draws a rounded corner as an arc ("A") in the bar's path.
  const rounded = (container: HTMLElement, series: number) =>
    [
      ...([...container.querySelectorAll('.recharts-bar')][series]?.querySelectorAll('.recharts-bar-rectangle path') ??
        []),
    ].map(p => (p.getAttribute('d') ?? '').includes('A'));

  it('rounds only the top of a stack, and only the far end of a plain bar', async () => {
    const two = [
      {key: 'a', label: 'A'},
      {key: 'b', label: 'B'},
    ];
    const d = [
      {w: 'W1', a: 3, b: 4},
      {w: 'W2', a: 2, b: 5},
    ];
    const stacked = mount({component: 'BarChart', x: 'w', stacked: true, series: two, data: {'@path': '/d'}}, {d});
    await settle();
    expect(rounded(stacked.container, 0)).toEqual([false, false]);
    expect(rounded(stacked.container, 1)).toEqual([true, true]);
    stacked.unmount();
    const plain = mount({component: 'BarChart', x: 'w', series: two, data: {'@path': '/d'}}, {d});
    await settle();
    const path = plain.container.querySelector('.recharts-bar-rectangle path')?.getAttribute('d') ?? '';
    // Two arcs at the top, none at the baseline.
    expect(path.match(/A/g)).toHaveLength(2);
  });
});
