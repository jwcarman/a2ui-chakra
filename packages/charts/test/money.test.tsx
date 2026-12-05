import './setup';
import {afterAll, afterEach, beforeAll, describe, expect, it, vi} from 'vitest';
import type {ReactNode} from 'react';
import {act, cleanup, fireEvent, renderHook, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {A2uiThemeContext, DEFAULT_THEME, createChakraCatalog} from '@jwcarman/a2ui-chakra';
import {defineChakraCatalog} from '@jwcarman/a2ui-chakra/catalog';
import {renderMessages, surface} from '@jwcarman/a2ui-chakra/testing';
import {charts} from '../src/catalog';
import {chartsUi} from '../src';
import {chartCurrency, plotValue, useValueFormat} from '../src/common';

// jsdom has no layout: give elements a size so Recharts draws the bars, slices, points and their labels.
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

const usd = (minorUnits: number) => ({minorUnits, currency: 'USD'});

describe('plotValue', () => {
  it('plots money under money as whole units of its currency', () => {
    expect(plotValue(usd(15050), 'money')).toBe(150.5);
    expect(plotValue({minorUnits: 150, currency: 'JPY'}, 'money')).toBe(150);
    expect(plotValue({minorUnits: 1500, currency: 'USD'}, 'money', {USD: 3})).toBe(1.5);
  });

  it('plots only money under money, and only finite numbers under any other format', () => {
    expect(plotValue(150.5, 'money')).toBeUndefined();
    expect(plotValue({minorUnits: 1.5, currency: 'USD'}, 'money')).toBeUndefined();
    expect(plotValue({minorUnits: 150, currency: 'usd'}, 'money')).toBeUndefined();
    expect(plotValue(usd(15050), 'decimal')).toBeUndefined();
    expect(plotValue(usd(15050), undefined)).toBeUndefined();
    expect(plotValue(150.5, 'decimal')).toBe(150.5);
    expect(plotValue(Number.NaN, 'decimal')).toBeUndefined();
    expect(plotValue('150', 'currency')).toBeUndefined();
  });
});

describe('chartCurrency', () => {
  it("is the first money value's currency among the given fields", () => {
    expect(chartCurrency([{a: 1, b: 'x'}, {a: {minorUnits: 1, currency: 'EUR'}}, {a: usd(1)}], ['a'])).toBe('EUR');
    expect(chartCurrency([{a: usd(1), b: {minorUnits: 1, currency: 'EUR'}}], ['b'])).toBe('EUR');
    expect(chartCurrency([{a: 1}], ['a'])).toBeUndefined();
  });
});

describe('useValueFormat', () => {
  const wrap = (theme: Partial<typeof DEFAULT_THEME>) =>
    function Wrapper({children}: {children: ReactNode}) {
      return (
        <A2uiThemeContext.Provider value={{...DEFAULT_THEME, locale: 'en-US', ...theme}}>
          {children}
        </A2uiThemeContext.Provider>
      );
    };

  it('shows money ticks in the currency with cents only when there are some, and tooltips with fixed digits', () => {
    const {result} = renderHook(() => useValueFormat('money', 'USD'), {wrapper: wrap({})});
    expect(result.current.tick(150)).toBe('$150');
    expect(result.current.tick(150.5)).toBe('$150.50');
    expect(result.current.tip(150)).toBe('$150.00');
    expect(result.current.tip(usd(15050))).toBe('$150.50');
  });

  it("uses the provider's digits for the currency", () => {
    const {result} = renderHook(() => useValueFormat('money', 'USD'), {wrapper: wrap({currencyDigits: {USD: 3}})});
    expect(result.current.tip(1.5)).toBe('$1.500');
  });

  it('shows other formats as the formatter does', () => {
    const {result} = renderHook(() => useValueFormat('percent', undefined), {wrapper: wrap({})});
    expect(result.current.tick(0.25)).toBe('25%');
    expect(result.current.tip(0.25)).toBe('25%');
  });

  it('shows plain numbers when a money chart has no money to take a currency from', () => {
    const {result} = renderHook(() => useValueFormat('money', undefined), {wrapper: wrap({})});
    expect(result.current.tick(1.5)).toBe('1.5');
  });
});

const def = defineChakraCatalog({id: 'https://example.test/charts/v1', extensions: [charts]});
const catalog = createChakraCatalog(def, [chartsUi]);
const mount = (component: {component: string} & Record<string, unknown>, d: unknown) =>
  renderMessages(surface([{id: 'root', data: {'@path': '/d'}, ...component}], {d}, def.id), {
    catalog,
    theme: {locale: 'en-US'},
  });
const settle = () =>
  act(async () => {
    await new Promise(r => setTimeout(r, 20));
  });

const money = [
  {m: 'North', a: usd(15050), b: usd(9000)},
  {m: 'South', a: usd(4000), b: usd(12000)},
];
const one = [{key: 'a', label: 'Alpha'}];
const MONEY_CHARTS: [string, Record<string, unknown>][] = [
  ['BarChart', {x: 'm', series: one, format: 'money'}],
  ['LineChart', {x: 'm', series: one, format: 'money'}],
  ['AreaChart', {x: 'm', series: one, format: 'money'}],
  ['BarList', {x: 'm', y: 'a', format: 'money'}],
  ['BarSegment', {x: 'm', y: 'a', format: 'money'}],
  ['DonutChart', {x: 'm', y: 'a', format: 'money'}],
  ['RadarChart', {x: 'm', series: one, format: 'money'}],
  ['Sparkline', {x: 'm', y: 'a', format: 'money'}],
  ['ScatterChart', {x: 'a', y: 'b', xFormat: 'money', format: 'money'}],
];

describe.each(MONEY_CHARTS)('%s under money', (component, props) => {
  it('draws money values and shows $150.50 for 15050 cents in its table', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const {container} = mount({component, ...props}, money);
    await settle();
    expect(container.querySelector('svg, [style*="--bar-"]'), component).not.toBeNull();
    await userEvent.click(screen.getByText('Table'));
    expect(screen.getAllByText('$150.50').length).toBeGreaterThan(0);
    expect(spy.mock.calls).toEqual([]);
    spy.mockRestore();
  });

  it('leaves a value in another currency out, and draws the rest', async () => {
    const stray = [...money, {m: 'East', a: {minorUnits: 777, currency: 'EUR'}, b: {minorUnits: 777, currency: 'EUR'}}];
    mount({component, ...props}, stray);
    await settle();
    await userEvent.click(screen.getByText('Table'));
    expect(screen.getAllByText('$150.50').length).toBeGreaterThan(0);
    expect(screen.queryByText(/7\.77/)).toBeNull();
  });
});

describe('money in the drawn chart', () => {
  /** Moves the mouse to (x, y) over the chart until Recharts shows its tooltip, and returns the tooltip's text. */
  const hover = async (container: HTMLElement, [x, y]: [number, number]) => {
    const wrapper = container.querySelector<HTMLElement>('.recharts-wrapper');
    expect(wrapper).not.toBeNull();
    wrapper!.getBoundingClientRect = () =>
      ({x: 0, y: 0, left: 0, top: 0, right: 600, bottom: 400, width: 600, height: 400, toJSON: () => ({})}) as DOMRect;
    for (let i = 0; i < 5; i++) {
      await act(async () => {
        fireEvent.mouseEnter(wrapper!, {clientX: x + i, clientY: y});
        fireEvent.mouseOver(wrapper!, {clientX: x + i, clientY: y});
        fireEvent.mouseMove(wrapper!, {clientX: x + i, clientY: y});
        await new Promise(r => setTimeout(r, 40));
      });
    }
    return container.querySelector('.recharts-tooltip-wrapper')?.textContent ?? '';
  };

  it.each(['BarChart', 'DonutChart', 'BarList', 'BarSegment'])(
    '%s shows $150.50 in its value labels',
    async component => {
      const props = MONEY_CHARTS.find(([name]) => name === component)![1];
      const {container} = mount({component, ...props}, money);
      await settle();
      expect(container.textContent).toContain('$150.50');
    },
  );

  // The pointer over North: the left of a line or area, the top of a radar (its first spoke).
  it.each([
    ['LineChart', 100, 150],
    ['AreaChart', 100, 150],
    ['RadarChart', 300, 60],
  ] as const)('%s shows $150.50 in its tooltip', async (component, x, y) => {
    const props = MONEY_CHARTS.find(([name]) => name === component)![1];
    const {container} = mount({component, ...props}, money);
    await settle();
    expect(await hover(container, [x, y])).toMatch(/Alpha\s*\$150\.50/);
  });

  it('ScatterChart shows both money values in a point tooltip', async () => {
    const {container} = mount({component: 'ScatterChart', x: 'a', y: 'b', xFormat: 'money', format: 'money'}, money);
    await settle();
    const point = container.querySelector('.recharts-scatter-symbol');
    expect(point).not.toBeNull();
    await act(async () => {
      fireEvent.mouseEnter(point!);
      fireEvent.mouseOver(point!);
    });
    await settle();
    expect(container.textContent).toContain('a: $150.50');
    expect(container.textContent).toContain('b: $90.00');
  });

  it('a normalized LineChart tooltip shows the real amount', async () => {
    const {container} = mount({component: 'LineChart', x: 'm', series: one, format: 'money', normalize: true}, money);
    await settle();
    const tip = await hover(container, [100, 150]);
    expect(tip).toMatch(/Alpha\s*\$150\.50/);
  });
});

describe('BarSegment values', () => {
  /** The text of every leaf element: the values over the bar, the legend and a shown tooltip, one string each. */
  const leaves = (container: HTMLElement) =>
    [...container.querySelectorAll('*')].filter(e => e.children.length === 0).map(e => e.textContent ?? '');

  it('shows each value over the bar in the chart format, not as the drawn number', async () => {
    const {container} = mount({component: 'BarSegment', x: 'm', y: 'a', format: 'money'}, money);
    await settle();
    expect(leaves(container)).not.toContain('150.5');
    expect(leaves(container).filter(t => t === '$150.50').length).toBeGreaterThan(1);
  });

  it('shows a percent value as a percent over the bar', async () => {
    const {container} = mount({component: 'BarSegment', x: 'm', y: 'a', format: 'percent'}, [
      {m: 'North', a: 0.25},
      {m: 'South', a: 0.75},
    ]);
    await settle();
    expect(leaves(container)).not.toContain('0.25');
    expect(leaves(container).filter(t => t === '25%').length).toBeGreaterThan(1);
  });

  it('shows a hovered segment in the chart format', async () => {
    const {container} = mount({component: 'BarSegment', x: 'm', y: 'a', format: 'money'}, money);
    await settle();
    const before = leaves(container).filter(t => t === '$150.50').length;
    // The bar's segments are the sized boxes with no text of their own until hovered; North's is the first.
    const segment = [...container.querySelectorAll<HTMLElement>('[style*="--bar-percent"]')].find(e => !e.textContent);
    expect(segment).toBeDefined();
    await act(async () => {
      fireEvent.mouseMove(segment!);
    });
    expect(leaves(container)).not.toContain('150.5');
    expect(leaves(container).filter(t => t === '$150.50')).toHaveLength(before + 1);
  });
});
