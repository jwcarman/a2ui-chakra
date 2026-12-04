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
const mount = (component: {component: string} & Record<string, unknown>, model: Record<string, unknown>, theme?: Theme) =>
  renderMessages(surface([{id: 'root', ...component}], model, def.id), {catalog, theme});
/** Every CSS rule Chakra has inserted so far, as one string. */
const css = () =>
  [...document.styleSheets].flatMap(sheet => [...sheet.cssRules].map(rule => rule.cssText)).join('\n') +
  [...document.querySelectorAll('style')].map(el => el.textContent ?? '').join('\n');
const settle = () => act(async () => {
  await new Promise(r => setTimeout(r, 20));
});

const rows = [{region: 'North', sales: 4200}, {region: 'South', sales: 3100}, {region: 'East', sales: 2600}];

describe('drawn charts', () => {
  it('tints BarList bars from any chart color token, not only *.solid ones', async () => {
    // An app names its colors however it likes (a2ui-agent uses series.spruce); the bar is that color at 25% opacity.
    const system = createA2uiSystem({theme: {semanticTokens: {colors: {series: {spruce: {value: '#2A6F5C'}}}}}});
    const {container} = mount({component: 'BarList', x: 'region', y: 'sales', data: {'@path': '/d'}}, {d: rows}, {system, chartColors: ['series.spruce']});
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
    const {container} = mount({component: 'BarChart', x: 'region', series: [{key: 'sales', label: 'Sales'}], format: 'currency', data: {'@path': '/d'}}, {d: rows});
    await settle();
    const fills = [...container.querySelectorAll('.recharts-bar-rectangle path')].map(p => p.getAttribute('fill'));
    expect(fills).toHaveLength(3);
    expect(new Set(fills).size).toBe(1);
    expect(container.textContent).toContain('$4,200');
  });

  it('draws a bar per series for each row, stacked or not, in either orientation', async () => {
    const two = [{key: 'sales', label: 'Sales'}, {key: 'cost', label: 'Cost'}];
    const model = {d: rows.map(r => ({...r, cost: r.sales / 2}))};
    for (const extra of [{}, {stacked: true}, {orientation: 'horizontal'}]) {
      const {container, unmount} = mount({component: 'BarChart', x: 'region', series: two, data: {'@path': '/d'}, ...extra}, model);
      await settle();
      expect(container.querySelectorAll('.recharts-bar-rectangle path')).toHaveLength(6);
      unmount();
    }
  });

  it('shows a scatter point tooltip with its name and both values', async () => {
    const {container} = mount(
      {component: 'ScatterChart', x: 'a', y: 'b', pointLabel: 'name', data: {'@path': '/d'}},
      {d: [{name: 'Store 1', a: 120, b: 7}, {name: 'Store 2', a: 80, b: 3}]},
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
});
