// @vitest-environment node
import {describe, expect, it} from 'vitest';
import {z} from 'zod';
import {CommonSchemas as C} from '@a2ui/web_core/v1_0';
import {
  CHART_FORMAT,
  COMMON,
  CONVENTIONS,
  FAMILIES,
  FORMAT,
  ORIENTATION,
  SIZE,
  STAT_FORMAT,
  TONE,
  VALUE_FORMAT,
  WEIGHT,
  conditional,
  defineContainer,
  defineInput,
  listOf,
} from '../../src/catalog/index';
import {checkRules} from '../../src/rules';
import {
  childItems,
  isContainerApi,
  isInputApi,
  isListOf,
  isSharedEnum,
  unwrapSchema,
} from '../../src/catalog/chakra/rules';

const api = (name: string, shape: z.ZodRawShape, describe: string | null = 'A probe component.') => {
  const schema = z.object({...shape, ...COMMON}).strict();
  return {name, schema: describe === null ? schema : schema.describe(describe)};
};
const text = C.DynamicString.describe('Some text.');

describe('checkRules', () => {
  it('passes an API built only from the shared primitives', () => {
    const apis = [
      defineInput(
        'Probe',
        C.DynamicString.describe('The value.'),
        {size: SIZE.optional().describe('Size.')},
        'A probe input.',
      ),
      api('Text', {text, tone: conditional(TONE).optional().describe('Tone.')}),
      api('Table', {
        title: text,
        data: listOf(z.object({a: z.string()})).describe('Rows.'),
        format: FORMAT.optional().describe('Format.'),
      }),
    ];
    expect(checkRules(apis)).toEqual([]);
  });

  it('flags a schema that is not an object', () => {
    expect(checkRules([{name: 'Probe', schema: z.string().describe('Nope.')}])).toEqual([
      'Probe: the schema is not an object',
    ]);
  });

  it('flags an input whose label is optional', () => {
    const probe = api('Probe', {
      label: text.optional(),
      value: text,
      '@checks': z.array(C.CheckRule).optional().describe('Checks.'),
      '@accessibility': C.AccessibilityAttributes.optional().describe('Accessibility.'),
      action: C.Action.optional().describe('Action.'),
    });
    expect(checkRules([probe])).toContain('Probe: the input\'s "label" must be required');
  });

  it('names the exact problem in each message', () => {
    expect(checkRules([api('Probe', {gap: z.enum(['sm', 'md', 'lg']).optional().describe('Gap.')})])).toEqual([
      'Probe: "gap" is not the shared size enum',
    ]);
    expect(
      checkRules([
        api('Probe', {tone: z.enum(['neutral', 'info', 'success', 'warning', 'error']).optional().describe('T.')}),
      ]),
    ).toEqual(['Probe: "tone" is not the shared conditional tone']);
    expect(checkRules([api('Probe', {legend: text})])).toEqual(['Probe: "legend" is a banned prop name']);
    expect(checkRules([api('Probe', {options: z.array(z.string()).describe('O.')})])).toEqual([
      'Probe: "options" must be built with listOf (or childItems, for items that name child components)',
    ]);
    expect(
      checkRules([
        api('Probe', {items: childItems(z.object({title: z.string(), child: C.ComponentId})).describe('I.')}),
      ]),
    ).toEqual([]);
  });

  it("checks that a list's items list their required fields first, as agents may write them positionally too", () => {
    const items = listOf(z.object({icon: z.string().optional(), action: z.string()})).describe('I.');
    expect(checkRules([api('Probe', {items})])).toEqual([
      'Probe items: required "action" follows optional "icon"; required props come first',
    ]);
    expect(checkRules([api('Probe', {a: z.string()})])).toEqual(['Probe: "a" has no describe text']);
    expect(checkRules([api('Probe', {a: z.string().describe('The sql rows.')})])).toEqual([
      'Probe: "a" describe text uses analytics or SQL wording',
    ]);
    expect(checkRules([api('Probe', {a: text}, null)])).toEqual(['Probe: the component has no describe text']);
    expect(checkRules([api('Probe', {a: text}, 'Shows revenue.')])).toEqual([
      "Probe: the component's describe text uses analytics or SQL wording",
    ]);
  });

  it('only asks a chart for fields when it takes data', () => {
    expect(checkRules([api('Bar', {title: text})], {charts: true})).toEqual([]);
    const data = listOf(z.object({a: z.string()})).describe('Rows.');
    expect(checkRules([api('Bar', {data})], {charts: true})).toEqual([
      'Bar: a chart that takes data must name "x"',
      'Bar: a chart that takes data must name "y" or "series"',
    ]);
    expect(checkRules([api('Bar', {data})])).toEqual([]);
  });

  it("lists an input's missing props one by one", () => {
    const probe = api('Probe', {
      label: text,
      value: text,
      '@accessibility': C.AccessibilityAttributes.optional().describe('A.'),
    });
    expect(checkRules([probe])).toEqual(['Probe: an input needs "@checks"', 'Probe: an input needs "action"']);
  });

  it("flags a component without an input's value as no input at all", () => {
    expect(
      checkRules([api('Probe', {label: text, '@accessibility': C.AccessibilityAttributes.optional().describe('A.')})]),
    ).toEqual([]);
  });

  it('flags an input without a label', () => {
    const broken = api('Probe', {
      value: text,
      description: text,
      '@checks': z.array(C.CheckRule).optional().describe('Checks.'),
      '@accessibility': C.AccessibilityAttributes.optional().describe('Accessibility.'),
      action: C.Action.optional().describe('Action.'),
    });
    expect(checkRules([broken])).toEqual([expect.stringContaining('label')]);
  });

  it('flags an input without checks or accessibility', () => {
    const broken = api('Probe', {
      label: text,
      value: text,
      '@checks': z.array(C.CheckRule).optional().describe('Checks.'),
    });
    expect(checkRules([broken]).join('\n')).toContain('@accessibility');
  });

  it('accepts @checks on a component that is not an input, such as a submit button that waits for valid fields', () => {
    const submit = api('Submit', {label: text, '@checks': z.array(C.CheckRule).optional().describe('Checks.')});
    expect(checkRules([submit])).toEqual([]);
  });

  it('flags a tone that is a fresh enum, even with the same values', () => {
    const broken = api('Probe', {
      tone: z.enum(['neutral', 'info', 'success', 'warning', 'error']).optional().describe('Tone.'),
    });
    expect(checkRules([broken])).toEqual([expect.stringContaining('tone')]);
  });

  it('flags a banned prop name', () => {
    expect(checkRules([api('Probe', {helperText: text})])).toEqual([expect.stringContaining('helperText')]);
  });

  it('flags text outside the text components', () => {
    expect(checkRules([api('Card', {text})])).toEqual([expect.stringContaining('text')]);
    expect(checkRules([api('Blockquote', {text})])).toEqual([]);
  });

  it('flags an items prop not built with listOf', () => {
    const broken = api('Probe', {items: z.array(z.string()).describe('Items.')});
    expect(checkRules([broken])).toEqual([expect.stringContaining('items')]);
  });

  it('flags a chart with data but no x', () => {
    const data = listOf(z.object({a: z.string()})).describe('Rows.');
    const chart = (shape: z.ZodRawShape) => api('Bar', {data, ...shape});
    expect(checkRules([chart({y: text})], {charts: true})).toEqual([expect.stringContaining('x')]);
    expect(checkRules([chart({x: text})], {charts: true})).toEqual([expect.stringContaining('y')]);
    expect(checkRules([chart({x: text, y: text})], {charts: true})).toEqual([]);
    expect(checkRules([chart({x: text, series: text})], {charts: true})).toEqual([]);
  });

  it('flags missing describe text and analytics wording', () => {
    expect(checkRules([api('Probe', {a: text}, null)])).toEqual([expect.stringContaining('describe')]);
    expect(checkRules([api('Probe', {a: z.string()})])).toEqual([expect.stringContaining('describe')]);
    expect(checkRules([api('Probe', {a: z.string().describe('Rows from the sql query.')})])).toEqual([
      expect.stringContaining('wording'),
    ]);
  });

  describe.each([
    ['size', SIZE],
    ['gap', SIZE],
    ['format', FORMAT],
    ['format', STAT_FORMAT],
    ['format', CHART_FORMAT],
    ['format', VALUE_FORMAT],
    ['xFormat', FORMAT],
    ['xFormat', CHART_FORMAT],
    ['orientation', ORIENTATION],
  ])('the shared %s enum', (prop, shared) => {
    const values = [...shared.options] as [string, ...string[]];
    it('flags a fresh enum with the same values', () => {
      expect(checkRules([api('Probe', {[prop]: z.enum(values).optional().describe('P.')})])).toEqual([
        expect.stringContaining(prop),
      ]);
    });
    it('flags a fresh enum built from the shared options array itself', () => {
      expect(
        checkRules([api('Probe', {[prop]: z.enum(shared.options as [string, ...string[]]).describe('P.')})]),
      ).toEqual([expect.stringContaining(prop)]);
    });
    it('accepts the shared enum in either wrapper order', () => {
      expect(checkRules([api('Probe', {[prop]: shared.optional().describe('P.')})])).toEqual([]);
      expect(checkRules([api('Probe', {[prop]: shared.describe('P.').optional()})])).toEqual([]);
      expect(checkRules([api('Probe', {[prop]: shared.describe('P.')})])).toEqual([]);
    });
  });

  describe('the shared conditional tone', () => {
    it('is the only tone a component may take: a bare tone enum, or one with an item-level mark, is flagged', () => {
      expect(checkRules([api('Probe', {tone: TONE.optional().describe('P.')})])).toEqual([
        'Probe: "tone" is not the shared conditional tone',
      ]);
    });
    it('accepts conditional(TONE) in either wrapper order', () => {
      expect(checkRules([api('Probe', {tone: conditional(TONE).optional().describe('P.')})])).toEqual([]);
      expect(checkRules([api('Probe', {tone: conditional(TONE).describe('P.').optional()})])).toEqual([]);
    });
  });

  describe('the format enums', () => {
    it('add money, phone, email, url, dates, badge, list and boolean to the number formats', () => {
      const numbers = ['integer', 'decimal', 'currency', 'percent', 'compact'];
      expect(FORMAT.options).toEqual(numbers);
      expect(STAT_FORMAT.options).toEqual([...numbers, 'money']);
      expect(CHART_FORMAT.options).toEqual([...numbers, 'money']);
      expect(VALUE_FORMAT.options).toEqual([
        ...numbers,
        'money',
        'phone',
        'email',
        'url',
        'date',
        'dateTime',
        'time',
        'badge',
        'list',
        'boolean',
      ]);
    });

    it('are each their own shared enum', () => {
      expect(isSharedEnum(STAT_FORMAT, FORMAT)).toBe(false);
      expect(isSharedEnum(CHART_FORMAT, STAT_FORMAT)).toBe(false);
      expect(isSharedEnum(VALUE_FORMAT.optional(), VALUE_FORMAT)).toBe(true);
    });

    it('are named in the conventions: currency is a plain number, money its own shape', () => {
      for (const word of ['money', 'phone', 'email', 'url']) expect(CONVENTIONS).toContain(word);
      expect(CONVENTIONS).toContain("currency is a plain number in the app's currency");
      expect(CONVENTIONS).toContain('{"minorUnits", "currency"}');
    });

    // Every prop that offers money says what currency reads, so an agent holding an amount with its own currency picks money.
    it('send an agent from currency to money wherever money is offered', () => {
      const withMoney = (s: z.ZodTypeAny, at: string): [string, string | undefined][] => {
        if ([STAT_FORMAT, CHART_FORMAT, VALUE_FORMAT].some(e => isSharedEnum(s, e))) return [[at, s.description]];
        const inner = unwrapSchema(s);
        if (inner instanceof z.ZodObject)
          return Object.entries(inner.shape as z.ZodRawShape).flatMap(([k, v]) => withMoney(v, `${at}.${k}`));
        if (inner instanceof z.ZodArray) return withMoney(inner.element as z.ZodTypeAny, `${at}[]`);
        if (inner instanceof z.ZodUnion) return (inner.options as z.ZodTypeAny[]).flatMap(o => withMoney(o, at));
        return [];
      };
      const props = Object.values(FAMILIES).flatMap(f => f.apis.flatMap(a => withMoney(a.schema, a.name)));
      expect(props.map(([at]) => at)).toEqual(['DataList.items[].format', 'Stat.format', 'DataTable.columns[].format']);
      for (const [at, text] of props) {
        expect(text, at).toContain(
          "currency is a plain number in the app's currency; for an amount with its own currency, use money",
        );
        expect(text, at).toContain('{"minorUnits", "currency"}');
      }
    });
  });

  it.each(['items', 'options', 'data'])('accepts %s built with listOf in either wrapper order', prop => {
    const list = listOf(z.object({a: z.string()}));
    expect(checkRules([api('Probe', {[prop]: list.optional().describe('L.')})])).toEqual([]);
    expect(checkRules([api('Probe', {[prop]: list.describe('L.').optional()})])).toEqual([]);
    expect(checkRules([api('Probe', {[prop]: list.describe('L.')})])).toEqual([]);
  });

  describe('prop order: required first, then optional, weight last', () => {
    // Agents may call a component positionally, in prop order, so a required prop after an optional one is filled by
    // the wrong argument: BarList("Top items", $/top, "name", "count") would put the rows into the description.
    it('flags a required prop that follows an optional one', () => {
      const broken = api('Probe', {title: text.optional(), data: listOf(z.object({a: z.string()})).describe('Rows.')});
      expect(checkRules([broken])).toEqual([
        'Probe: required "data" follows optional "title"; required props come first',
      ]);
    });
    it('accepts required props first and optional ones after', () => {
      expect(
        checkRules([api('Probe', {data: listOf(z.object({a: z.string()})).describe('Rows.'), title: text.optional()})]),
      ).toEqual([]);
    });
    it('defineInput puts a required extra right after value, and optional extras after action', () => {
      const probe = defineInput(
        'Probe',
        text,
        {min: z.number().optional().describe('Min.'), max: z.number().describe('Max.')},
        'A probe input.',
      );
      expect(Object.keys(probe.schema.shape)).toEqual([
        'label',
        'value',
        'max',
        'description',
        'disabled',
        '@checks',
        '@accessibility',
        'action',
        'min',
        'visible',
        'weight',
      ]);
      expect(checkRules([probe])).toEqual([]);
    });
    it('defineContainer puts required extras, then child, before its optional props', () => {
      const probe = defineContainer(
        'Probe',
        {trigger: C.ComponentId.describe('Trigger.'), placement: text.optional()},
        'A probe container.',
      );
      expect(Object.keys(probe.schema.shape)).toEqual([
        'trigger',
        'child',
        'title',
        'description',
        'actions',
        'placement',
        'visible',
        'weight',
      ]);
      expect(checkRules([probe])).toEqual([]);
    });
  });

  describe('the schema helpers', () => {
    it('unwrapSchema strips optional, nullable and default in any order', () => {
      const inner = z.string();
      expect(unwrapSchema(inner.optional())).toBe(inner);
      expect(unwrapSchema(inner.nullable().optional())).toBe(inner);
      expect(unwrapSchema(inner.default('x').nullable())).toBe(inner);
      expect(unwrapSchema(inner)).toBe(inner);
    });

    it('isSharedEnum needs an enum, and a shared one to compare with', () => {
      expect(isSharedEnum(TONE.optional(), TONE)).toBe(true);
      expect(isSharedEnum(SIZE, TONE)).toBe(false);
      expect(isSharedEnum(z.string(), TONE)).toBe(false);
      const plain = z.enum(['a', 'b']);
      expect(isSharedEnum(plain, plain)).toBe(false);
    });

    it('isListOf accepts only an array-or-binding union built by listOf', () => {
      expect(isListOf(listOf(z.string()).optional())).toBe(true);
      expect(isListOf(z.array(z.string()))).toBe(false);
      expect(isListOf(z.union([z.array(z.string()), z.string()]))).toBe(false);
      expect(isListOf(z.union([z.string(), C.DataBinding]))).toBe(false);
      expect(isListOf(z.union([z.array(z.string()), C.DataBinding, z.null()]))).toBe(false);
    });

    it('tells inputs and containers apart', () => {
      const input = defineInput('Probe', text, {}, 'A probe input.');
      const container = defineContainer('Box', {}, 'A probe container.');
      expect([isInputApi(input), isContainerApi(input)]).toEqual([true, false]);
      expect([isInputApi(container), isContainerApi(container)]).toEqual([false, true]);
    });
  });

  describe('the shared weight', () => {
    const bare = (shape: z.ZodRawShape) => ({
      name: 'Probe',
      schema: z.object(shape).strict().describe('A probe component.'),
    });
    // The probes leave visible out, so only weight's problems are read here; visible.test.tsx covers visible's.
    const weightProblems = (probe: ReturnType<typeof bare>) => checkRules([probe]).filter(p => p.includes('"weight"'));
    it('flags a component without weight', () => {
      expect(weightProblems(bare({title: text}))).toEqual(['Probe: the component needs the shared "weight"']);
    });
    it('flags a fresh z.number() weight', () => {
      expect(weightProblems(bare({weight: z.number().positive().optional().describe('W.')}))).toEqual([
        'Probe: "weight" is not the shared weight',
      ]);
    });
    it('flags a weight that is not the last prop, since positional calls would fill it first', () => {
      expect(weightProblems(bare({weight: WEIGHT, title: text}))).toEqual([
        expect.stringContaining('"weight" must be the last prop'),
      ]);
    });
    it('accepts the shared weight in either wrapper order', () => {
      expect(weightProblems(bare({weight: WEIGHT}))).toEqual([]);
      expect(weightProblems(bare({weight: WEIGHT.describe('W.')}))).toEqual([]);
    });
    it('accepts only positive numbers', () => {
      expect(WEIGHT.safeParse(2).success).toBe(true);
      expect(WEIGHT.safeParse(0).success).toBe(false);
      expect(WEIGHT.safeParse('1').success).toBe(false);
      expect(WEIGHT.safeParse(undefined).success).toBe(true);
    });
  });
});
