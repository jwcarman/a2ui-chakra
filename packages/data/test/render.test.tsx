import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {act, cleanup, screen, within} from '@testing-library/react';
import {createChakraCatalog} from '@jwcarman/a2ui-chakra';
import {defineCatalog} from '@jwcarman/a2ui-chakra/catalog';
import {renderMessages, surface} from '@jwcarman/a2ui-chakra/testing';
import {data} from '../src/catalog';
import {dataUi} from '../src';

afterEach(cleanup);

const def = defineCatalog({id: 'https://example.test/data/v1', collections: [data]});
const catalog = createChakraCatalog(def, [dataUi]);
const mount = (components: Parameters<typeof surface>[0], model: Record<string, unknown> = {}, theme = {}) =>
  renderMessages(surface(components, model, def.id), {catalog, theme});

const columns = [
  {key: 'name', label: 'Name'},
  {key: 'total', label: 'Total', format: 'currency'},
];

describe('Stat', () => {
  it('shows a skeleton while its binding is unset, then the value', async () => {
    const {container, processor} = mount([{id: 'root', component: 'Stat', label: 'Revenue', value: {'@path': '/rev'}}]);
    expect(container.querySelector('[aria-busy]')).not.toBeNull();
    expect(screen.getByText('Revenue')).toBeTruthy();
    await act(async () => {
      processor.processMessages([{version: '1.0', updateDataModel: {surfaceId: 's1', path: '/rev', value: '$412,300'}}] as never);
    });
    expect(screen.getByText('$412,300')).toBeTruthy();
    expect(container.querySelector('[aria-busy]')).toBeNull();
  });

  it('shows change with its trend arrow', () => {
    mount([{id: 'root', component: 'Stat', label: 'L', value: '8%', change: '+2% vs 2024', trend: 'up', tone: 'good'}]);
    expect(screen.getByText('+2% vs 2024')).toBeTruthy();
    expect(screen.getByLabelText('up')).toBeTruthy();
  });
});

describe('Stat sizes and trends', () => {
  it.each([
    ['a long value', 'A rather long value', 'down'],
    ['a medium value', '1,234,567.89 USD', 'flat'],
  ])('shows %s with its trend arrow', (_n, value, trend) => {
    mount([{id: 'root', component: 'Stat', label: 'L', value, change: 'vs last week', trend}]);
    expect(screen.getByTitle(value)).toBeTruthy();
    expect(screen.getByLabelText(trend)).toBeTruthy();
  });

  it('shows no arrow for an unknown trend', () => {
    const {container} = mount([{id: 'root', component: 'Stat', label: 'L', value: '1', change: 'vs 0'}]);
    expect(container.querySelector('svg[aria-label]')).toBeNull();
  });
});

describe('Insight', () => {
  it('renders a warning alert with title and text', () => {
    mount([{id: 'root', component: 'Insight', title: 'Partial year', text: 'Only 3 months of data.', tone: 'warning'}]);
    const alert = screen.getByRole('status');
    expect(within(alert).getByText('Partial year')).toBeTruthy();
    expect(within(alert).getByText('Only 3 months of data.')).toBeTruthy();
    // Chakra keeps the status in context, not the DOM: the tone shows as a different indicator icon and palette.
    const warningLook = alert.innerHTML + alert.className;
    cleanup();
    mount([{id: 'root', component: 'Insight', title: 'Partial year', text: 'Only 3 months of data.', tone: 'info'}]);
    const info = screen.getByRole('status');
    expect(info.innerHTML + info.className).not.toBe(warningLook);
  });
});

describe('DataTable', () => {
  it('formats cells with the provider currency and locale', () => {
    mount([{id: 'root', component: 'DataTable', columns, rows: {'@path': '/rows'}}], {rows: [{name: 'A', total: 1234}]}, {currency: 'GBP', locale: 'en-GB'});
    expect(screen.getByText('£1,234')).toBeTruthy();
  });

  it('shows a skeleton while rows are unset', () => {
    const {container} = mount([{id: 'root', component: 'DataTable', columns, rows: {'@path': '/rows'}}]);
    expect(container.querySelector('[aria-busy]')).not.toBeNull();
  });

  it('renders an empty table, without throwing, when rows is a string', () => {
    const {container} = mount([{id: 'root', component: 'DataTable', columns, rows: {'@path': '/rows'}}], {rows: 'oops'});
    expect(container.querySelector('table')).not.toBeNull();
    expect(container.querySelectorAll('tbody tr')).toHaveLength(0);
  });

  it('skips malformed rows and shows blank for missing or NaN cells', () => {
    const {container} = mount(
      [{id: 'root', component: 'DataTable', columns, rows: {'@path': '/rows'}}],
      {rows: [null, 'x', {name: 'ok', total: 5}, {name: 'nan', total: NaN}, {name: 'none'}]},
    );
    const bodyRows = container.querySelectorAll('tbody tr');
    expect(bodyRows).toHaveLength(3);
    expect(bodyRows[1]?.querySelectorAll('td')[1]?.textContent).toBe('');
    expect(bodyRows[2]?.querySelectorAll('td')[1]?.textContent).toBe('');
  });
});

describe('dataUi', () => {
  it('has an implementation for every API and vice versa', () => {
    expect(dataUi.name).toBe(data.name);
    expect(dataUi.implementations.map(i => i.name).sort()).toEqual(data.apis.map(a => a.name).sort());
  });
});

describe('samples', () => {
  const dir = join(import.meta.dirname, '../samples');
  const files = readdirSync(dir).filter(f => f.endsWith('.json')).sort();
  it('has one sample file per component', () => {
    expect(files.map(f => f.replace(/\.json$/, ''))).toEqual(data.apis.map(a => a.name).sort());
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
