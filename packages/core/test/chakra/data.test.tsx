import {afterEach, describe, expect, it} from 'vitest';
import {cleanup, screen, within} from '@testing-library/react';
import {FAMILIES, defineChakraCatalog} from '../../src/catalog/index';
import type {A2uiComponent} from '../../src/catalog/index';
import {createChakraCatalog} from '../../src/create-catalog';
import {FAMILY_UI} from '../../src/chakra/index';
import {checkRules, renderMessages, surface} from '../../src/testing';
import {DataTableApi, StatApi} from '../../src/catalog/chakra/data';
import {NumberInputApi} from '../../src/catalog/chakra/inputs';
import {FORMAT, STAT_FORMAT, VALUE_FORMAT, isSharedEnum} from '../../src/catalog/chakra/rules';

afterEach(cleanup);

const ID = 'https://example.test/chakra/data/v1';
const def = defineChakraCatalog({id: ID});
const catalog = createChakraCatalog(def);
const mount = (components: A2uiComponent[], model: Record<string, unknown> = {}) =>
  renderMessages(surface(components, model, ID), {catalog});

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

  it('offers money on Stat and money, phone, email and url on table columns; number inputs keep the number formats', () => {
    expect(isSharedEnum(StatApi.schema.shape.format, STAT_FORMAT)).toBe(true);
    expect(isSharedEnum(DataTableApi.schema.shape.columns.element.shape.format, VALUE_FORMAT)).toBe(true);
    expect(isSharedEnum(NumberInputApi.schema.shape.format, FORMAT)).toBe(true);
  });

  it('keeps model-facing text free of analytics terms', () => {
    const text =
      FAMILIES.data.apis.map(a => JSON.stringify(a.schema.description)).join(' ') + FAMILIES.data.instructions;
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
    mount([{id: 'root', component: 'Stat', label: 'Total', value: {'@path': '/total'}, format: 'currency'}], {
      total: 4200,
    });
    expect(screen.getByText('$4,200')).toBeTruthy();
  });

  it('shows a skeleton while the bound value is missing', () => {
    const {container} = mount([{id: 'root', component: 'Stat', label: 'Total', value: {'@path': '/total'}}]);
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
  });

  it('shows description, change and trend', () => {
    mount([
      {
        id: 'root',
        component: 'Stat',
        label: 'Total',
        value: 10,
        description: 'Since Monday',
        change: '+12% vs last week',
        trend: 'up',
        tone: 'success',
      },
    ]);
    expect(screen.getByText('Since Monday')).toBeTruthy();
    expect(screen.getByText('+12% vs last week')).toBeTruthy();
    expect(screen.getByLabelText('up')).toBeTruthy();
  });

  it('shows nothing for a bound value that is not a finite number', () => {
    mount([{id: 'root', component: 'Stat', label: 'Ratio', value: {'@path': '/r'}}], {r: Infinity});
    expect(screen.getByText('Ratio')).toBeTruthy();
    expect(screen.queryByText('∞')).toBeNull();
  });

  it('shows a bound money value in its own currency', () => {
    mount([{id: 'root', component: 'Stat', label: 'Owed', value: {'@path': '/owed'}, format: 'money'}], {
      owed: {minorUnits: 15000, currency: 'USD'},
    });
    expect(screen.getByText('$150.00')).toBeTruthy();
  });

  it('shows a malformed money value as raw text, without throwing', () => {
    mount([{id: 'root', component: 'Stat', label: 'Owed', value: {'@path': '/owed'}, format: 'money'}], {
      owed: {minorUnits: 1, currency: 'ZZ'},
    });
    expect(screen.getByText('{"minorUnits":1,"currency":"ZZ"}')).toBeTruthy();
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
    mount(
      [
        {
          id: 'root',
          component: 'DataTable',
          data: {'@path': '/rows'},
          columns: [
            {key: 'name', label: 'Customer'},
            {key: 'total', label: 'Total', align: 'right'},
          ],
        },
      ],
      {rows},
    );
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
    mount([
      {id: 'root', component: 'DataTable', data: rows, columns: [{key: 'name', label: 'Customer'}], highlightRow: 1},
    ]);
    const row = screen.getByText('Grace').closest('tr') as HTMLElement;
    expect(getComputedStyle(row).fontWeight).not.toBe(
      getComputedStyle(screen.getByText('Ada').closest('tr') as HTMLElement).fontWeight,
    );
    expect(within(row).getByText('Grace')).toBeTruthy();
  });

  it('shows a skeleton while the bound data is missing', () => {
    const {container} = mount([{id: 'root', component: 'DataTable', data: {'@path': '/rows'}, columns}]);
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
  });

  it('leaves a cell blank when its number is not finite', () => {
    mount(
      [
        {
          id: 'root',
          component: 'DataTable',
          data: {'@path': '/rows'},
          columns: [
            {key: 'name', label: 'Customer'},
            {key: 'total', label: 'Total', format: 'integer'},
          ],
        },
      ],
      {rows: [{name: 'Ada', total: Number.NaN}]},
    );
    const cells = [...(screen.getByText('Ada').closest('tr') as HTMLElement).querySelectorAll('td')].map(
      td => td.textContent,
    );
    expect(cells).toEqual(['Ada', '']);
  });

  describe('money, phone, email and url columns', () => {
    const contacts = [
      {key: 'name', label: 'Customer'},
      {key: 'owed', label: 'Owed', format: 'money'},
      {key: 'phone', label: 'Phone', format: 'phone'},
      {key: 'email', label: 'Email', format: 'email'},
      {key: 'site', label: 'Site', format: 'url'},
    ];
    const row = {
      name: 'Ada',
      owed: {minorUnits: 123450, currency: 'EUR'},
      phone: '+16145550142',
      email: 'ada@example.com',
      site: 'https://example.com/ada',
    };
    const show = (r: Record<string, unknown>) =>
      mount([{id: 'root', component: 'DataTable', data: {'@path': '/rows'}, columns: contacts}], {rows: [r]});

    it('shows money in its own currency, right-aligned', () => {
      show(row);
      const cell = screen.getByText('€1,234.50');
      expect(cell.tagName).toBe('TD');
      expect(getComputedStyle(cell).textAlign).toBe('end');
      expect(getComputedStyle(screen.getByText('Owed')).textAlign).toBe('end');
    });

    it('links a phone number to tel:, shown in the national format', () => {
      show(row);
      const link = screen.getByText('(614) 555-0142');
      expect(link.tagName).toBe('A');
      expect(link.getAttribute('href')).toBe('tel:+16145550142');
    });

    it('links an email address to mailto:', () => {
      show(row);
      expect(screen.getByText('ada@example.com').getAttribute('href')).toBe('mailto:ada@example.com');
    });

    it('links a web address in a new tab', () => {
      show(row);
      const link = screen.getByText('https://example.com/ada');
      expect(link.getAttribute('href')).toBe('https://example.com/ada');
      expect(link.getAttribute('target')).toBe('_blank');
      expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    });

    it('shows an address that is not http or https as plain text', () => {
      show({...row, site: 'javascript:alert(1)'});
      const cell = screen.getByText('javascript:alert(1)');
      expect(cell.tagName).toBe('TD');
      expect(cell.querySelector('a')).toBeNull();
    });

    it('left-aligns phone, email and url columns', () => {
      show(row);
      for (const label of ['Phone', 'Email', 'Site'])
        expect(getComputedStyle(screen.getByText(label)).textAlign, label).toBe('start');
      expect(getComputedStyle(screen.getByText('(614) 555-0142').closest('td') as HTMLElement).textAlign).toBe('start');
    });

    it('shows a value that is not a string as text, with no link', () => {
      show({...row, phone: 6145550142});
      const cell = screen.getByText('6145550142');
      expect(cell.tagName).toBe('TD');
      expect(cell.querySelector('a')).toBeNull();
    });
  });

  it('skips malformed rows and columns', () => {
    mount(
      [{id: 'root', component: 'DataTable', data: {'@path': '/rows'}, columns: [{key: 'name', label: 'Customer'}]}],
      {rows: [{name: 'Ada'}, 7, null, {name: 'Grace'}]},
    );
    expect(screen.getByText('Ada')).toBeTruthy();
    expect(screen.getByText('Grace')).toBeTruthy();
  });
});

describe('data validation', () => {
  const columns = [
    {key: 'name', label: 'Customer'},
    {key: 'total', label: 'Total'},
  ];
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
    const untouchable = new Proxy(
      {},
      {
        has: () => {
          throw new Error('read');
        },
        ownKeys: () => {
          throw new Error('read');
        },
      },
    );
    expect(validate?.(table({'@path': '/rows'}), {rows: [{name: 'Ada', total: 1}, untouchable]})).toEqual([]);
  });

  it('lists the fields of every row when a key is in none of them', () => {
    const [message] =
      validate?.(table({'@path': '/rows'}), {rows: [{name: 'Ada'}, 'oops', {name: 'Grace', amount: 3}]}) ?? [];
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

describe('value format options', () => {
  const column = DataTableApi.schema.shape.columns.element;
  const base = {key: 'status', label: 'Status'};

  it('accepts a badge column with tones, labels and emptyText', () => {
    const col = {
      ...base,
      format: 'badge',
      tones: {paid: 'success'},
      labels: {paid: 'Paid'},
      emptyText: '\u2014',
    };
    expect(column.safeParse(col).success).toBe(true);
  });

  it('accepts each of the new format words', () => {
    for (const format of ['date', 'dateTime', 'time', 'badge', 'list', 'boolean'])
      expect(column.safeParse({...base, format}).success, format).toBe(true);
  });

  it('refuses a tone outside the list, with a message naming the allowed tones', () => {
    const result = column.safeParse({...base, format: 'badge', tones: {paid: 'danger'}});
    expect(result.success).toBe(false);
    const message = result.success ? '' : result.error.issues.map(i => i.message).join(' ');
    for (const tone of ['neutral', 'info', 'success', 'warning', 'error']) expect(message).toContain(tone);
  });

  it('reports tones on a column that is not a badge, and labels on one with another format', () => {
    const components = (cols: unknown[]): A2uiComponent[] => [
      {id: 'orders', component: 'DataTable', data: [], columns: cols} as A2uiComponent,
    ];
    const validate = FAMILIES.data.validators?.DataTable;
    expect(validate?.(components([{...base, format: 'currency', tones: {a: 'info'}}]), {})).toEqual([
      'DataTable "orders" column status has tones, which only apply with format "badge"',
    ]);
    expect(validate?.(components([{...base, format: 'date', labels: {a: 'A'}}]), {})).toEqual([
      'DataTable "orders" column status has labels, which only apply with format "badge" or no format',
    ]);
    expect(validate?.(components([{...base, tones: {a: 'info'}}]), {})).toHaveLength(1);
    expect(
      validate?.(
        components([
          {...base, format: 'badge', tones: {a: 'info'}, labels: {a: 'A'}},
          {...base, labels: {}},
        ]),
        {},
      ),
    ).toEqual([]);
  });
});

describe('money validation', () => {
  const money = {minorUnits: 15050, currency: 'USD'};
  const stat = (format: string, value: unknown = {'@path': '/price'}): A2uiComponent[] => [
    {id: 's', component: 'Stat', label: 'Price', value, format} as A2uiComponent,
  ];
  const table = (format: string, data: unknown = {'@path': '/rows'}): A2uiComponent[] => [
    {
      id: 't',
      component: 'DataTable',
      data,
      columns: [
        {key: 'name', label: 'Customer'},
        {key: 'total', label: 'Total', format},
      ],
    } as A2uiComponent,
  ];
  const validateStat = FAMILIES.data.validators?.Stat;
  const validateTable = FAMILIES.data.validators?.DataTable;

  it('reports a money Stat bound to a plain number', () => {
    expect(validateStat?.(stat('money'), {price: 150.5})).toEqual([
      'Stat "s" reads /price, but money reads {"minorUnits", "currency"}; for a plain number use currency',
    ]);
  });

  it('reports a currency Stat bound to a money object', () => {
    expect(validateStat?.(stat('currency'), {price: money})).toEqual([
      'Stat "s" reads /price, but currency reads a plain number; for {"minorUnits", "currency"} use money',
    ]);
  });

  it('accepts a Stat whose value has the shape its format reads', () => {
    expect(validateStat?.(stat('money'), {price: money})).toEqual([]);
    expect(validateStat?.(stat('currency'), {price: 150.5})).toEqual([]);
  });

  it.each([
    ['a string', '150.50'],
    ['a lowercase currency code', {minorUnits: 100, currency: 'usd'}],
    ['fractional minorUnits', {minorUnits: 1.5, currency: 'USD'}],
    ['no currency', {minorUnits: 100}],
  ])('reports a money Stat holding %s', (_, value) => {
    expect(validateStat?.(stat('money'), {price: value})).toHaveLength(1);
  });

  it.each([
    ['an object without money keys', {amount: 5}],
    ['an array', [5]],
  ])('reports a currency Stat holding %s', (_, value) => {
    expect(validateStat?.(stat('currency'), {price: value})).toHaveLength(1);
  });

  it('says nothing for a Stat with an absent path, a literal value or another format', () => {
    expect(validateStat?.(stat('money'), {})).toEqual([]);
    expect(validateStat?.(stat('money', 150.5), {})).toEqual([]);
    expect(validateStat?.(stat('percent'), {price: money})).toEqual([]);
  });

  it('reports a money column whose rows hold plain numbers, naming the table and column', () => {
    expect(validateTable?.(table('money'), {rows: [{name: 'Ada', total: 150.5}]})).toEqual([
      'DataTable "t" reads /rows, but its total column is money, which reads {"minorUnits", "currency"}; for a plain number use currency',
    ]);
  });

  it('reports a currency column whose rows hold money objects', () => {
    expect(validateTable?.(table('currency'), {rows: [{name: 'Ada', total: money}]})).toEqual([
      'DataTable "t" reads /rows, but its total column is currency, which reads a plain number; for {"minorUnits", "currency"} use money',
    ]);
  });

  it('accepts columns whose rows have the shape their format reads, and empty cells', () => {
    expect(
      validateTable?.(table('money'), {
        rows: [
          {name: 'Ada', total: money},
          {name: 'Grace', total: null},
        ],
      }),
    ).toEqual([]);
    expect(validateTable?.(table('currency'), {rows: [{name: 'Ada', total: 3}]})).toEqual([]);
  });

  it.each([
    ['a string', '150.50'],
    ['a lowercase currency code', {minorUnits: 100, currency: 'usd'}],
    ['fractional minorUnits', {minorUnits: 1.5, currency: 'USD'}],
    ['no currency', {minorUnits: 100}],
  ])('reports a money column whose cell is %s', (_, total) => {
    expect(validateTable?.(table('money'), {rows: [{name: 'Ada', total}]})).toHaveLength(1);
  });

  it.each([
    ['an object without money keys', {amount: 5}],
    ['an array', [5]],
  ])('reports a currency column whose cell is %s', (_, total) => {
    expect(validateTable?.(table('currency'), {rows: [{name: 'Ada', total}]})).toHaveLength(1);
  });

  it('treats an empty string cell as empty under money', () => {
    expect(validateTable?.(table('money'), {rows: [{name: 'Ada', total: ''}]})).toEqual([]);
  });

  it('says nothing for absent paths, empty lists, rows without the field or literal data', () => {
    expect(validateTable?.(table('money'), {})[0]).toContain('nothing was ever put there'); // validateData's own report, not money's
    expect(validateTable?.(table('money'), {rows: []})).toEqual([]);
    expect(validateTable?.(table('money'), {rows: [{name: 'Ada', total: money}, {name: 'Grace'}]})).toEqual([]);
    expect(validateTable?.(table('money', [{name: 'a', total: 1.5}]), {})).toEqual([]);
  });

  it('reads rows only until the first offending row', () => {
    const untouchable = new Proxy(
      {},
      {
        has: () => {
          throw new Error('read');
        },
        get: () => {
          throw new Error('read');
        },
        ownKeys: () => {
          throw new Error('read');
        },
      },
    );
    expect(validateTable?.(table('money'), {rows: [{name: 'Ada', total: 1.5}, untouchable]})).toHaveLength(1);
  });

  it('reports a table column once however many rows are wrong', () => {
    expect(
      validateTable?.(table('money'), {
        rows: [
          {name: 'a', total: 1},
          {name: 'b', total: 2},
        ],
      }),
    ).toHaveLength(1);
  });

  it('reaches the combined catalog validator', () => {
    expect(def.validate(stat('money'), {price: 1})[0]).toContain('for a plain number use currency');
  });
});
