// @vitest-environment node
import Ajv2020 from 'ajv/dist/2020';
import {describe, expect, it} from 'vitest';
import {surfaceSchema, type CatalogDocument} from '@jwcarman/a2ui-surface-schema';
import extension from '@jwcarman/a2ui-surface-schema/schema/value-schema.schema.json';
import {defineChakraCatalog} from '@jwcarman/a2ui-chakra/catalog';
import {charts} from '../src/catalog';

// Each chart says what its rows hold (metadata.extensions.com_jwcarman_valueSchema), so a server can derive the schema of the data
// a chart's surface needs. The annotations must be valid, and the derived schema must type the fields each chart names.
describe("the charts' value-schema annotations", () => {
  const doc = defineChakraCatalog({
    id: 'https://example.test/charts/v1',
    extensions: [charts],
  }).catalog.toJson() as unknown as CatalogDocument;

  it('are valid component extensions', () => {
    const ajv = new Ajv2020({strict: false});
    ajv.addSchema(extension);
    const check = ajv.compile({$ref: `${extension.$id}#/$defs/ComponentExtension`});
    for (const api of charts.apis) {
      const annotation = doc.components[api.name]?.metadata?.extensions?.com_jwcarman_valueSchema;
      expect(annotation, api.name).toBeDefined();
      expect(check(annotation), `${api.name}: ${ajv.errorsText(check.errors)}`).toBe(true);
    }
  });

  it("type a chart's rows by the fields it names", () => {
    const {populate, unresolved} = surfaceSchema(doc, [
      {
        id: 'root',
        component: 'BarChart',
        data: {'@path': '/byRegion'},
        x: 'region',
        series: [
          {key: 'sales', label: 'Sales'},
          {key: 'cost', label: 'Cost'},
        ],
      },
      {
        id: 'scatter',
        component: 'ScatterChart',
        data: {'@path': '/points'},
        x: 'spend',
        y: 'revenue',
        pointLabel: 'name',
      },
    ]);
    expect(populate.properties).toEqual({
      byRegion: {
        type: 'array',
        items: {
          type: 'object',
          properties: {region: {type: ['string', 'number']}, sales: {type: 'number'}, cost: {type: 'number'}},
          required: ['region', 'sales', 'cost'],
        },
      },
      points: {
        type: 'array',
        items: {
          type: 'object',
          properties: {spend: {type: 'number'}, revenue: {type: 'number'}, name: {type: 'string'}},
          required: ['spend', 'revenue', 'name'],
        },
      },
    });
    expect(unresolved).toEqual([]);
  });

  // Every chart, so a path that names no prop of its chart (valid as an extension, but typing nothing) is caught.
  const CATEGORY = {type: ['string', 'number']};
  const NUMBER = {type: 'number'};
  const SERIES = [
    {key: 'sales', label: 'Sales'},
    {key: 'cost', label: 'Cost'},
  ];
  const CASES = [
    {
      component: 'BarChart',
      props: {x: 'region', series: SERIES},
      fields: {region: CATEGORY, sales: NUMBER, cost: NUMBER},
    },
    {
      component: 'LineChart',
      props: {x: 'month', series: SERIES},
      fields: {month: CATEGORY, sales: NUMBER, cost: NUMBER},
    },
    {
      component: 'AreaChart',
      props: {x: 'month', series: SERIES},
      fields: {month: CATEGORY, sales: NUMBER, cost: NUMBER},
    },
    {
      component: 'RadarChart',
      props: {x: 'skill', series: SERIES},
      fields: {skill: CATEGORY, sales: NUMBER, cost: NUMBER},
    },
    {component: 'DonutChart', props: {x: 'slice', y: 'size'}, fields: {slice: CATEGORY, size: NUMBER}},
    {component: 'BarList', props: {x: 'item', y: 'count'}, fields: {item: CATEGORY, count: NUMBER}},
    {component: 'BarSegment', props: {x: 'part', y: 'size'}, fields: {part: CATEGORY, size: NUMBER}},
    {
      component: 'ScatterChart',
      props: {x: 'spend', y: 'revenue', pointLabel: 'name'},
      fields: {spend: NUMBER, revenue: NUMBER, name: {type: 'string'}},
    },
    {component: 'ScatterChart', props: {x: 'spend', y: 'revenue'}, fields: {spend: NUMBER, revenue: NUMBER}},
    {component: 'Sparkline', props: {y: 'value', x: 'month'}, fields: {value: NUMBER, month: CATEGORY}},
    {component: 'Sparkline', props: {y: 'value'}, fields: {value: NUMBER}},
  ];
  it.each(CASES)("types $component's rows by $props", ({component, props, fields}) => {
    const {populate, unresolved} = surfaceSchema(doc, [{id: 'root', component, data: {'@path': '/rows'}, ...props}]);
    expect(populate.properties).toEqual({
      rows: {type: 'array', items: {type: 'object', properties: fields, required: Object.keys(fields)}},
    });
    expect(unresolved).toEqual([]);
  });

  // Under money, a chart's value fields hold money objects; ScatterChart's x does under xFormat money.
  const MONEY = {
    type: 'object',
    properties: {minorUnits: {type: 'integer'}, currency: {type: 'string', pattern: '^[A-Z]{3}$'}},
    required: ['minorUnits', 'currency'],
    additionalProperties: false,
  };
  const MONEY_CASES = [
    {
      component: 'BarChart',
      props: {x: 'region', series: SERIES, format: 'money'},
      fields: {region: CATEGORY, sales: MONEY, cost: MONEY},
    },
    {
      component: 'LineChart',
      props: {x: 'month', series: SERIES, format: 'money'},
      fields: {month: CATEGORY, sales: MONEY, cost: MONEY},
    },
    {
      component: 'AreaChart',
      props: {x: 'month', series: SERIES, format: 'money'},
      fields: {month: CATEGORY, sales: MONEY, cost: MONEY},
    },
    {
      component: 'RadarChart',
      props: {x: 'skill', series: SERIES, format: 'money'},
      fields: {skill: CATEGORY, sales: MONEY, cost: MONEY},
    },
    {component: 'DonutChart', props: {x: 'slice', y: 'size', format: 'money'}, fields: {slice: CATEGORY, size: MONEY}},
    {component: 'BarList', props: {x: 'item', y: 'count', format: 'money'}, fields: {item: CATEGORY, count: MONEY}},
    {component: 'BarSegment', props: {x: 'part', y: 'size', format: 'money'}, fields: {part: CATEGORY, size: MONEY}},
    {
      component: 'ScatterChart',
      props: {x: 'spend', y: 'revenue', xFormat: 'money'},
      fields: {spend: MONEY, revenue: NUMBER},
    },
    {
      component: 'ScatterChart',
      props: {x: 'spend', y: 'revenue', format: 'money'},
      fields: {spend: NUMBER, revenue: MONEY},
    },
    {component: 'Sparkline', props: {y: 'value', format: 'money'}, fields: {value: MONEY}},
    {
      component: 'BarChart',
      props: {x: 'region', series: SERIES, format: 'currency'},
      fields: {region: CATEGORY, sales: NUMBER, cost: NUMBER},
    },
  ];
  it.each(MONEY_CASES)("types $component's rows by $props", ({component, props, fields}) => {
    const {populate, unresolved} = surfaceSchema(doc, [{id: 'root', component, data: {'@path': '/rows'}, ...props}]);
    expect(populate.properties).toEqual({
      rows: {type: 'array', items: {type: 'object', properties: fields, required: Object.keys(fields)}},
    });
    expect(unresolved).toEqual([]);
  });

  it('cover every chart in the table above', () => {
    expect([...new Set(CASES.map(c => c.component))].sort()).toEqual(charts.apis.map(api => api.name).sort());
  });
});
