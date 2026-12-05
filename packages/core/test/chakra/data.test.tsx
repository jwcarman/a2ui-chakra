import {afterEach, describe, expect, it} from 'vitest';
import {cleanup, screen, within} from '@testing-library/react';
import {FAMILIES, defineChakraCatalog} from '../../src/catalog/index';
import type {A2uiComponent} from '../../src/catalog/index';
import {createChakraCatalog} from '../../src/create-catalog';
import {FAMILY_UI} from '../../src/chakra/index';
import {checkRules, renderMessages, surface} from '../../src/testing';

afterEach(cleanup);

const ID = 'https://example.test/chakra/data/v1';
const def = defineChakraCatalog({id: ID});
const catalog = createChakraCatalog(def);
const mount = (components: A2uiComponent[], model: Record<string, unknown> = {}) => renderMessages(surface(components, model, ID), {catalog});

describe('data family', () => {
  it('registers every component with an implementation', () => {
    expect(FAMILIES.data.apis.map(a => a.name)).toEqual(['Stat', 'DataTable']);
    expect(FAMILY_UI.data.map(i => i.name)).toEqual(['Stat', 'DataTable']);
    expect(FAMILIES.data.instructions).not.toBe('');
    expect(FAMILIES.data.validators?.DataTable).toBeDefined();
  });

  it('passes the rules check', () => {
    expect(checkRules(FAMILIES.data.apis)).toEqual([]);
  });

  it('keeps model-facing text free of analytics terms', () => {
    const text = FAMILIES.data.apis.map(a => JSON.stringify(a.schema.description)).join(' ') + FAMILIES.data.instructions;
    expect(text).not.toMatch(/sql|@result|revenue|spend|analytics|query/i);
  });
});

describe('Stat', () => {
  it('formats a number value with its format', () => {
    mount([{id: 'root', component: 'Stat', label: 'Open orders', value: 1234, format: 'integer'}]);
    expect(screen.getByText('Open orders')).toBeTruthy();
    expect(screen.getByText('1,234')).toBeTruthy();
  });

  it('formats a percent value as a fraction', () => {
    mount([{id: 'root', component: 'Stat', label: 'Share', value: 0.25, format: 'percent'}]);
    expect(screen.getByText('25%')).toBeTruthy();
  });

  it('shows a text value as is, even with a format', () => {
    mount([{id: 'root', component: 'Stat', label: 'Next ship date', value: 'Mar 7', format: 'integer'}]);
    expect(screen.getByText('Mar 7')).toBeTruthy();
  });

  it('shows a bound value and updates when it is not yet set', () => {
    mount([{id: 'root', component: 'Stat', label: 'Total', value: {'@path': '/total'}, format: 'currency'}], {total: 4200});
    expect(screen.getByText('$4,200')).toBeTruthy();
  });

  it('shows a skeleton while the bound value is missing', () => {
    const {container} = mount([{id: 'root', component: 'Stat', label: 'Total', value: {'@path': '/total'}}]);
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
  });

  it('shows description, change and trend', () => {
    mount([{id: 'root', component: 'Stat', label: 'Total', value: 10, description: 'Since Monday', change: '+12% vs last week', trend: 'up', tone: 'success'}]);
    expect(screen.getByText('Since Monday')).toBeTruthy();
    expect(screen.getByText('+12% vs last week')).toBeTruthy();
    expect(screen.getByLabelText('up')).toBeTruthy();
  });

  it('shows nothing for a bound value that is not a finite number', () => {
    mount([{id: 'root', component: 'Stat', label: 'Ratio', value: {'@path': '/r'}}], {r: Infinity});
    expect(screen.getByText('Ratio')).toBeTruthy();
    expect(screen.queryByText('∞')).toBeNull();
  });

  it('shrinks a long value so a row of tiles stays even', () => {
    const sizeOf = (value: string) => {
      mount([{id: 'root', component: 'Stat', label: 'L', value}]);
      const size = parseFloat(getComputedStyle(screen.getByText(value)).fontSize);
      cleanup();
      return size;
    };
    const short = sizeOf('$4,200');
    const medium = sizeOf('12,345 orders');
    const long = sizeOf('Waiting on the warehouse');
    expect(short).toBeGreaterThan(medium);
    expect(medium).toBeGreaterThan(long);
  });
});

describe('DataTable', () => {
  const columns = [
    {key: 'name', label: 'Customer'},
    {key: 'total', label: 'Total', align: 'right', format: 'currency'},
    {key: 'share', label: 'Share', format: 'percent'},
  ];
  const rows = [
    {name: 'Ada', total: 1200, share: 0.5},
    {name: 'Grace', total: 800, share: 0.25},
  ];

  it('formats cells per column', () => {
    mount([{id: 'root', component: 'DataTable', title: 'Customers', data: {'@path': '/rows'}, columns}], {rows});
    expect(screen.getByText('Customers')).toBeTruthy();
    expect(screen.getByText('$1,200')).toBeTruthy();
    expect(screen.getByText('25%')).toBeTruthy();
    expect(screen.getByText('Grace')).toBeTruthy();
  });

  it('right-aligns a column with align right, and left-aligns the others', () => {
    mount([{id: 'root', component: 'DataTable', data: {'@path': '/rows'}, columns: [{key: 'name', label: 'Customer'}, {key: 'total', label: 'Total', align: 'right'}]}], {rows});
    const total = screen.getByText('Total');
    const name = screen.getByText('Customer');
    expect(getComputedStyle(total).textAlign).toBe('end');
    expect(getComputedStyle(name).textAlign).toBe('start');
    expect(getComputedStyle(screen.getByText('1200')).textAlign).toBe('end');
  });

  it('accepts literal rows', () => {
    mount([{id: 'root', component: 'DataTable', data: rows, columns: [{key: 'name', label: 'Customer'}]}]);
    expect(screen.getByText('Ada')).toBeTruthy();
  });

  it('emphasises the highlighted row', () => {
    mount([{id: 'root', component: 'DataTable', data: rows, columns: [{key: 'name', label: 'Customer'}], highlightRow: 1}]);
    const row = screen.getByText('Grace').closest('tr') as HTMLElement;
    expect(getComputedStyle(row).fontWeight).not.toBe(getComputedStyle(screen.getByText('Ada').closest('tr') as HTMLElement).fontWeight);
    expect(within(row).getByText('Grace')).toBeTruthy();
  });

  it('shows a skeleton while the bound data is missing', () => {
    const {container} = mount([{id: 'root', component: 'DataTable', data: {'@path': '/rows'}, columns}]);
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
  });

  it('leaves a cell blank when its number is not finite', () => {
    mount([{id: 'root', component: 'DataTable', data: {'@path': '/rows'}, columns: [{key: 'name', label: 'Customer'}, {key: 'total', label: 'Total', format: 'integer'}]}], {rows: [{name: 'Ada', total: Number.NaN}]});
    const cells = [...(screen.getByText('Ada').closest('tr') as HTMLElement).querySelectorAll('td')].map(td => td.textContent);
    expect(cells).toEqual(['Ada', '']);
  });

  it('skips malformed rows and columns', () => {
    mount([{id: 'root', component: 'DataTable', data: {'@path': '/rows'}, columns: [{key: 'name', label: 'Customer'}]}], {rows: [{name: 'Ada'}, 7, null, {name: 'Grace'}]});
    expect(screen.getByText('Ada')).toBeTruthy();
    expect(screen.getByText('Grace')).toBeTruthy();
  });
});

describe('data validation', () => {
  const columns = [{key: 'name', label: 'Customer'}, {key: 'total', label: 'Total'}];
  const table = (data: unknown): A2uiComponent[] => [{id: 't', component: 'DataTable', data, columns} as A2uiComponent];
  const validate = FAMILIES.data.validators?.DataTable;

  it('says nothing for a table with literal data', () => {
    expect(validate?.(table([{name: 'a'}]), {})).toEqual([]);
  });

  it('reports a bound path that holds no rows', () => {
    const [message] = validate?.(table({'@path': '/rows'}), {}) ?? [];
    expect(message).toContain('DataTable "t" reads /rows');
    expect(message).toContain('nothing was ever put there');
  });

  it('accepts a field that only later rows have: an optional field is a field', () => {
    expect(validate?.(table({'@path': '/rows'}), {rows: [{name: 'Ada'}, {name: 'Grace', total: 3}]})).toEqual([]);
  });

  it('reads no row past the first when the first has every key', () => {
    const untouchable = new Proxy({}, {has: () => { throw new Error('read'); }, ownKeys: () => { throw new Error('read'); }});
    expect(validate?.(table({'@path': '/rows'}), {rows: [{name: 'Ada', total: 1}, untouchable]})).toEqual([]);
  });

  it('lists the fields of every row when a key is in none of them', () => {
    const [message] = validate?.(table({'@path': '/rows'}), {rows: [{name: 'Ada'}, 'oops', {name: 'Grace', amount: 3}]}) ?? [];
    expect(message).toContain('fields [name, amount]');
    expect(message).toContain('no total');
  });

  it('accepts a bound path holding an empty list: no rows is a real answer', () => {
    expect(validate?.(table({'@path': '/rows'}), {rows: []})).toEqual([]);
  });

  it('names the missing keys and the fields that exist', () => {
    const [message] = validate?.(table({'@path': '/rows'}), {rows: [{name: 'Ada', amount: 3}]}) ?? [];
    expect(message).toContain('fields [name, amount]');
    expect(message).toContain('no total');
    expect(message).toContain('every column key must be a field');
  });

  it('is clean when every column key is a field', () => {
    expect(validate?.(table({'@path': '/rows'}), {rows: [{name: 'Ada', total: 3}]})).toEqual([]);
  });

  it('reaches the combined catalog validator', () => {
    expect(def.validate(table({'@path': '/rows'}), {rows: [{name: 'Ada'}]})[0]).toContain('no total');
  });
});
