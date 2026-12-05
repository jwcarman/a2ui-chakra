// @vitest-environment node
import Ajv2020 from 'ajv/dist/2020';
import {describe, expect, it} from 'vitest';
import {surfaceSchema, type CatalogDocument} from '@jwcarman/a2ui-surface-schema';
import extension from '@jwcarman/a2ui-surface-schema/schema/value-schema.schema.json';
import {CONTACT_CASES, MONEY_SCHEMA, defineChakraCatalog} from '../src/catalog/index';

// A few components say what their bound paths hold (metadata.extensions.com_jwcarman_valueSchema) where inference from their props
// can't: a table's rows, a date's format, a page number the user changes. The annotations must be valid, and a server
// deriving a surface's data-model schema from the catalog must get the types they describe.
describe('the value-schema annotations', () => {
  const doc = defineChakraCatalog({
    id: 'https://example.test/chakra/v1',
  }).catalog.toJson() as unknown as CatalogDocument;
  const annotated = Object.entries(doc.components).filter(
    ([, schema]) => schema.metadata?.extensions?.com_jwcarman_valueSchema,
  );

  it('are on these components, and valid', () => {
    expect(annotated.map(([name]) => name)).toEqual([
      'DataList',
      'TextField',
      'MoneyInput',
      'DateTimeInput',
      'Pagination',
      'Stat',
      'DataTable',
    ]);
    const ajv = new Ajv2020({strict: false});
    ajv.addSchema(extension);
    const check = ajv.compile({$ref: `${extension.$id}#/$defs/ComponentExtension`});
    for (const [name, schema] of annotated) {
      expect(
        check(schema.metadata?.extensions?.com_jwcarman_valueSchema),
        `${name}: ${ajv.errorsText(check.errors)}`,
      ).toBe(true);
    }
  });

  it('type the data a surface needs and the values it submits', () => {
    const {populate, submit, unresolved} = surfaceSchema(doc, [
      {id: 'root', component: 'Column', children: ['revenue', 'mood', 'orders', 'when', 'pages']},
      {id: 'revenue', component: 'Stat', label: 'Revenue', value: {'@path': '/revenue'}, format: 'currency'},
      {id: 'mood', component: 'Stat', label: 'Mood', value: {'@path': '/mood'}},
      {
        id: 'orders',
        component: 'DataTable',
        data: {'@path': '/orders'},
        columns: [
          {key: 'customer', label: 'Customer'},
          {key: 'items', label: 'Items', format: 'integer'},
          {key: 'total', label: 'Total', format: 'currency'},
        ],
      },
      {id: 'when', component: 'DateTimeInput', label: 'Delivery', value: {'@path': '/delivery'}, type: 'datetime'},
      {id: 'pages', component: 'Pagination', value: {'@path': '/page'}, total: {'@path': '/count'}},
    ]);
    expect(populate.properties).toEqual({
      revenue: {type: 'number'},
      mood: {type: ['string', 'number']},
      orders: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            customer: {type: ['string', 'number', 'boolean', 'null']},
            items: {type: ['integer', 'null']},
            total: {type: ['number', 'null']},
          },
          required: ['customer', 'items', 'total'],
        },
      },
      delivery: {type: 'string', pattern: String.raw`^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$`},
      page: {type: 'integer', minimum: 1},
      count: {type: 'integer', minimum: 0},
    });
    expect(populate.required).toEqual(['revenue', 'mood', 'orders', 'count']);
    expect(submit.properties).toEqual({
      delivery: {type: 'string', pattern: String.raw`^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$`},
      page: {type: 'integer', minimum: 1},
    });
    expect(unresolved).toEqual([]);
  });

  it('type a path a tone rule reads as a boolean', () => {
    const {populate} = surfaceSchema(doc, [
      {
        id: 'root',
        component: 'Badge',
        text: 'Overdue',
        tone: [{if: {'@path': '/bad'}, then: 'error'}, {then: 'success'}],
      },
    ]);
    expect(populate.properties).toEqual({bad: {type: 'boolean'}});
  });

  it('derive a contract from the getting-started tone example without conflicting types', () => {
    expect(() =>
      surfaceSchema(doc, [
        {
          id: 'root',
          component: 'Stat',
          label: 'Overdue',
          value: {'@path': '/overdue/count'},
          tone: [
            {if: {'@path': '/overdue/any'}, then: 'error'},
            {if: {'@path': '/dueSoon/any'}, then: 'warning'},
            {then: 'success'},
          ],
        },
      ]),
    ).not.toThrow();
  });

  it('type money as its object, and phone, email and url as strings', () => {
    expect(MONEY_SCHEMA).toEqual({
      type: 'object',
      properties: {minorUnits: {type: 'integer'}, currency: {type: 'string', pattern: '^[A-Z]{3}$'}},
      required: ['minorUnits', 'currency'],
      additionalProperties: false,
    });
    const {populate} = surfaceSchema(doc, [
      {id: 'root', component: 'Column', children: ['owed', 'customers']},
      {id: 'owed', component: 'Stat', label: 'Owed', value: {'@path': '/owed'}, format: 'money'},
      {
        id: 'customers',
        component: 'DataTable',
        data: {'@path': '/customers'},
        columns: [
          {key: 'balance', label: 'Balance', format: 'money'},
          {key: 'phone', label: 'Phone', format: 'phone'},
          {key: 'email', label: 'Email', format: 'email'},
          {key: 'site', label: 'Site', format: 'url'},
        ],
      },
    ]);
    // An empty cell is null, as in every column.
    const orNull = (schema: {type: string}) => ({...schema, type: [schema.type, 'null']});
    expect(populate.properties).toEqual({
      owed: MONEY_SCHEMA,
      customers: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            balance: orNull(MONEY_SCHEMA),
            phone: orNull(CONTACT_CASES.phone),
            email: orNull(CONTACT_CASES.email),
            site: orNull(CONTACT_CASES.url),
          },
          required: ['balance', 'phone', 'email', 'site'],
        },
      },
    });
  });

  it("type a money input's value as money or null, which it writes when emptied", () => {
    const {populate, submit} = surfaceSchema(doc, [
      {id: 'price', component: 'MoneyInput', label: 'Price', value: {'@path': '/price'}},
    ]);
    expect(submit.properties).toEqual({price: {anyOf: [MONEY_SCHEMA, {type: 'null'}]}});
    expect(populate.required ?? []).not.toContain('price');
  });

  it("type each DataList item's bound value by that item's own format", () => {
    const {populate, unresolved} = surfaceSchema(doc, [
      {
        id: 'facts',
        component: 'DataList',
        items: [
          {label: 'Total', value: {'@path': '/order/total'}, format: 'money'},
          {label: 'Phone', value: {'@path': '/order/phone'}, format: 'phone'},
          {label: 'Items', value: {'@path': '/order/count'}, format: 'integer'},
          {label: 'Note', value: {'@path': '/order/note'}},
          {label: 'Status', value: 'Shipped'},
        ],
      },
    ]);
    expect(unresolved).toEqual([]);
    const order = (populate.properties as Record<string, {properties: Record<string, unknown>} | undefined>).order;
    expect(order?.properties).toEqual({
      total: MONEY_SCHEMA,
      phone: CONTACT_CASES.phone,
      count: {type: 'integer'},
      note: {type: ['string', 'number', 'boolean']},
    });
  });

  it('type a column or fact by the new format words, a table cell staying nullable', () => {
    const {populate, unresolved} = surfaceSchema(doc, [
      {id: 'root', component: 'Column', children: ['orders', 'facts']},
      {
        id: 'orders',
        component: 'DataTable',
        data: {'@path': '/orders'},
        columns: [
          {key: 'placed', label: 'Placed', format: 'date'},
          {key: 'shipped', label: 'Shipped', format: 'dateTime'},
          {key: 'slot', label: 'Slot', format: 'time'},
          {key: 'paid', label: 'Paid', format: 'boolean'},
          {key: 'tags', label: 'Tags', format: 'list'},
          {key: 'status', label: 'Status', format: 'badge'},
        ],
      },
      {
        id: 'facts',
        component: 'DataList',
        items: [
          {label: 'Placed', value: {'@path': '/order/placed'}, format: 'date'},
          {label: 'Shipped', value: {'@path': '/order/shipped'}, format: 'dateTime'},
          {label: 'Slot', value: {'@path': '/order/slot'}, format: 'time'},
          {label: 'Paid', value: {'@path': '/order/paid'}, format: 'boolean'},
          {label: 'Tags', value: {'@path': '/order/tags'}, format: 'list'},
          {label: 'Status', value: {'@path': '/order/status'}, format: 'badge'},
        ],
      },
    ]);
    expect(unresolved).toEqual([]);
    const wall = {type: 'string', pattern: String.raw`^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$`};
    const instant = {type: 'string', format: 'date-time'};
    const day = {type: 'string', format: 'date'};
    const time = {type: 'string', pattern: String.raw`^\d{2}:\d{2}(:\d{2})?$`};
    const order = (populate.properties as Record<string, {properties: Record<string, unknown>}>).order;
    expect(order?.properties).toEqual({
      placed: {anyOf: [day, instant, wall]},
      shipped: {anyOf: [instant, wall]},
      slot: time,
      paid: {type: 'boolean'},
      tags: {type: 'array', items: {type: ['string', 'number']}},
      status: {type: ['string', 'number', 'boolean']},
    });
    const orders = (populate.properties as Record<string, {items: {properties: Record<string, unknown>}}>).orders;
    expect(orders?.items.properties).toEqual({
      placed: {anyOf: [{anyOf: [day, instant, wall]}, {type: 'null'}]},
      shipped: {anyOf: [{anyOf: [instant, wall]}, {type: 'null'}]},
      slot: {...time, type: ['string', 'null']},
      paid: {type: ['boolean', 'null']},
      tags: {type: ['array', 'null'], items: {type: ['string', 'number']}},
      status: {type: ['string', 'number', 'boolean', 'null']},
    });
  });

  it('give a date or a time by the picker type', () => {
    const typed = (type?: string) =>
      surfaceSchema(doc, [
        {id: 'when', component: 'DateTimeInput', label: 'When', value: {'@path': '/when'}, ...(type ? {type} : {})},
      ]).submit.properties;
    expect(typed()).toEqual({when: {type: 'string', format: 'date'}});
    expect(typed('time')).toEqual({when: {type: 'string', pattern: String.raw`^\d{2}:\d{2}(:\d{2})?$`}});
  });

  it('give a date and time as a date-time instant when the catalog says datetimes are instants', () => {
    const instantDoc = defineChakraCatalog({
      id: 'https://example.test/chakra/v1',
      dateTime: 'instant',
    }).catalog.toJson() as unknown as CatalogDocument;
    const typed = (type?: string) =>
      surfaceSchema(instantDoc, [
        {id: 'when', component: 'DateTimeInput', label: 'When', value: {'@path': '/when'}, ...(type ? {type} : {})},
      ]).submit.properties;
    expect(typed('datetime')).toEqual({when: {type: 'string', format: 'date-time'}});
    expect(typed()).toEqual({when: {type: 'string', format: 'date'}});
    expect(typed('time')).toEqual({when: {type: 'string', pattern: String.raw`^\d{2}:\d{2}(:\d{2})?$`}});
  });

  it("give a text field's value by its type: a phone, an email or a web address", () => {
    const typed = (type?: string) =>
      surfaceSchema(doc, [
        {
          id: 'contact',
          component: 'TextField',
          label: 'Contact',
          value: {'@path': '/contact'},
          ...(type ? {type} : {}),
        },
      ]).submit.properties;
    expect(typed('tel')).toEqual({contact: CONTACT_CASES.phone});
    expect(typed('email')).toEqual({contact: CONTACT_CASES.email});
    expect(typed('url')).toEqual({contact: CONTACT_CASES.url});
    expect(typed()).toEqual({contact: {type: 'string'}});
    expect(typed('password')).toEqual({contact: {type: 'string'}});
  });
});
