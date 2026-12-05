// @vitest-environment node
import {describe, expect, it} from 'vitest';
import {z} from 'zod';
import {basicCatalog, CommonSchemas as C} from '@a2ui/web_core/v1_0';
import {
  ALL_FAMILIES,
  CONVENTIONS,
  FAMILIES,
  defineChakraCatalog,
  defineContainer,
  defineInput,
  listOf,
} from '../../src/catalog/index';
import {isContainerApi, isInputApi, isListOf} from '../../src/catalog/chakra/rules';
import {checkRules} from '../../src/rules';

const probe = (name: string) => ({name, schema: z.object({label: z.string()})});

describe('defineChakraCatalog', () => {
  it('builds a catalog with no basic components', () => {
    const def = defineChakraCatalog({id: 'x', excludeFamilies: ALL_FAMILIES});
    expect([...def.catalog.components.keys()]).toEqual([]);
    expect([...def.catalog.functions.keys()]).toEqual([...basicCatalog.functions.keys()]);
  });

  it('starts its instructions with the conventions, then one paragraph per included family', () => {
    const def = defineChakraCatalog({id: 'x', excludeFamilies: ['overlays']});
    expect(def.instructions.startsWith(CONVENTIONS)).toBe(true);
    expect(def.instructions).not.toContain('Dialog');
    expect(def.families).toEqual(ALL_FAMILIES.filter(f => f !== 'overlays'));
  });

  it('says once, plainly, that action is optional and never a placeholder, and every action prop agrees', () => {
    // @a2ui/agent's Express rule 14 tells the model that action is required and to pass a dummy event; the catalog text overrides it.
    expect(CONVENTIONS).toContain('action is optional on every component that has one');
    expect(CONVENTIONS).toContain('never pass a placeholder event');
    const def = defineChakraCatalog({id: 'x'});
    expect(def.instructions).not.toMatch(/strictly required|dummy/i);
    for (const family of Object.values(FAMILIES)) {
      for (const api of family.apis) {
        const action = (api.schema as z.ZodObject<z.ZodRawShape>).shape.action;
        if (!action) continue;
        expect(action.isOptional(), api.name).toBe(true);
        expect(action.description, api.name).toMatch(/Leave it out unless/);
      }
    }
    expect(FAMILIES.overlays.instructions).toMatch(/leave the trigger button's action out/);
    expect(FAMILIES.inputs.instructions).toMatch(/leave an input's action out/);
  });

  it('throws when an extension takes the name of an included family, whose implementations would be looked up instead', () => {
    expect(() => defineChakraCatalog({id: 'x', extensions: [{name: 'data', apis: [probe('Mine')]}]})).toThrow(
      /Extension "data".*family/,
    );
    expect(() =>
      defineChakraCatalog({id: 'x', excludeFamilies: ['data'], extensions: [{name: 'data', apis: [probe('Mine')]}]}),
    ).not.toThrow();
  });

  it('throws naming both owners when an extension redefines a family component', () => {
    const saved = FAMILIES.status.apis;
    FAMILIES.status.apis = [probe('Badge')];
    try {
      expect(() => defineChakraCatalog({id: 'x', extensions: [{name: 'mine', apis: [probe('Badge')]}]})).toThrow(
        /"Badge".*"status".*"mine"/,
      );
    } finally {
      FAMILIES.status.apis = saved;
    }
  });

  it('combines every family and extension validator', () => {
    const saved = FAMILIES.data.validators;
    FAMILIES.data.validators = {DataTable: () => ['from data']};
    try {
      const def = defineChakraCatalog({
        id: 'x',
        extensions: [{name: 'mine', apis: [probe('Mine')], validate: () => ['from mine']}],
      });
      expect(def.validate([], {})).toEqual(['from data', 'from mine']);
    } finally {
      FAMILIES.data.validators = saved;
    }
  });
});

describe('excludeFamilies', () => {
  it('leaves an excluded family out of components, instructions and validation', () => {
    const {apis, intro, guidance, validators} = FAMILIES.overlays;
    FAMILIES.overlays.apis = [probe('Dialog')];
    FAMILIES.overlays.intro = 'Overlays open over the page.';
    FAMILIES.overlays.guidance = {Dialog: 'a centred window.'};
    FAMILIES.overlays.validators = {Dialog: () => ['from overlays']};
    try {
      const without = defineChakraCatalog({id: 'x', excludeFamilies: ['overlays']});
      expect([...without.catalog.components.keys()]).not.toContain('Dialog');
      expect(without.instructions).not.toContain('Overlays open');
      expect(without.validate([], {})).toEqual([]);
      const withIt = defineChakraCatalog({id: 'x'});
      expect([...withIt.catalog.components.keys()]).toContain('Dialog');
      expect(withIt.instructions.indexOf('Overlays open over the page.')).toBeGreaterThan(CONVENTIONS.length);
      expect(withIt.validate([], {})).toEqual(['from overlays']);
    } finally {
      Object.assign(FAMILIES.overlays, {apis, intro, guidance, validators});
    }
  });
});

describe('family guidance', () => {
  const allNames = Object.values(FAMILIES).flatMap(f => f.apis.map(a => a.name));
  const names = (text: string) => allNames.filter(n => new RegExp(`\\b${n}\\b`).test(text));

  it.each(ALL_FAMILIES)('%s has an intro and one single-line guidance entry per component', family => {
    const f = FAMILIES[family];
    expect(f.intro.trim()).not.toBe('');
    expect(Object.keys(f.guidance)).toEqual(f.apis.map(a => a.name));
    for (const [name, line] of Object.entries(f.guidance)) {
      expect(line.trim(), name).not.toBe('');
      expect(line, name).not.toContain('\n');
    }
    expect(Object.keys(f.validators ?? {}).every(n => f.apis.some(a => a.name === n))).toBe(true);
  });

  it.each(ALL_FAMILIES)('%s names no component in its intro, and each line names only its own', family => {
    const f = FAMILIES[family];
    expect(names(f.intro)).toEqual([]);
    for (const [name, line] of Object.entries(f.guidance)) expect(names(line), name).toEqual([]);
  });

  // A description that sends the agent to another component ("use Slider for a rough amount") points at nothing once
  // that component is excluded. Only structural names stay: an id that must name a Button, and weight's Row or Column.
  const STRUCTURAL = new Set(['Button', 'Row', 'Column']);
  const descriptions = (s: z.ZodTypeAny): string[] => {
    const own = s.description ? [s.description] : [];
    if (s instanceof z.ZodObject) return [...own, ...Object.values(s.shape as z.ZodRawShape).flatMap(descriptions)];
    if (s instanceof z.ZodOptional || s instanceof z.ZodNullable)
      return [...own, ...descriptions(s.unwrap() as z.ZodTypeAny)];
    if (s instanceof z.ZodArray) return [...own, ...descriptions(s.element as z.ZodTypeAny)];
    if (s instanceof z.ZodUnion) return [...own, ...(s.options as z.ZodTypeAny[]).flatMap(descriptions)];
    return own;
  };

  it.each(ALL_FAMILIES)('%s describes its props without sending the agent to another component', family => {
    for (const api of FAMILIES[family].apis) {
      for (const text of descriptions(api.schema))
        expect(
          names(text).filter(n => n !== api.name && !STRUCTURAL.has(n)),
          `${api.name}: ${text}`,
        ).toEqual([]);
    }
  });

  it('renders a family as its intro, then a line per component', () => {
    const def = defineChakraCatalog({id: 'x', excludeFamilies: ALL_FAMILIES.filter(f => f !== 'navigation')});
    const paragraph = def.instructions.split('\n').slice(2).join('\n');
    expect(paragraph).toBe(
      `${FAMILIES.navigation.intro}\n- Breadcrumb: ${FAMILIES.navigation.guidance.Breadcrumb}\n- Pagination: ${FAMILIES.navigation.guidance.Pagination}`,
    );
    expect(FAMILIES.navigation.instructions).toBe(paragraph);
  });
});

describe('excludeComponents', () => {
  it('leaves one component out of the catalog, the instructions and validation, and keeps the rest of its family', () => {
    const def = defineChakraCatalog({id: 'x', excludeComponents: ['DataTable']});
    expect([...def.catalog.components.keys()]).not.toContain('DataTable');
    expect([...def.catalog.components.keys()]).toContain('Stat');
    expect(def.instructions).not.toMatch(/\bDataTable\b/);
    expect(def.instructions).toContain(`- Stat: ${FAMILIES.data.guidance.Stat}`);
    expect(def.instructions).toContain(FAMILIES.data.intro);
    // The data family's DataTable check goes with it.
    expect(def.validate([{id: 't', component: 'DataTable', data: {'@path': '/rows'}, columns: []}], {})).toEqual([]);
    expect(
      defineChakraCatalog({id: 'x'}).validate(
        [{id: 't', component: 'DataTable', data: {'@path': '/rows'}, columns: []}],
        {},
      ),
    ).not.toEqual([]);
  });

  it('drops a family whose every component is excluded', () => {
    const def = defineChakraCatalog({id: 'x', excludeComponents: ['Dialog', 'Drawer']});
    expect(def.instructions).not.toContain(FAMILIES.overlays.intro);
    expect(def.collections.map(c => c.name)).not.toContain('overlays');
    expect(def.families).not.toContain('overlays');
  });

  it('lets an extension supply its own component of an excluded name', () => {
    const mine = {name: 'DataTable', schema: z.object({rows: z.string()})};
    const def = defineChakraCatalog({
      id: 'x',
      excludeComponents: ['DataTable'],
      extensions: [{name: 'mine', apis: [mine], instructions: 'DataTable: my own table.'}],
    });
    expect(def.catalog.components.get('DataTable')).toBeDefined();
    expect(def.instructions).toContain('DataTable: my own table.');
    expect(def.validate([{id: 't', component: 'DataTable', rows: 'x'}], {})).toEqual([]);
  });

  it('still throws when an extension redefines a component that is not excluded', () => {
    expect(() => defineChakraCatalog({id: 'x', extensions: [{name: 'mine', apis: [probe('DataTable')]}]})).toThrow(
      /"DataTable".*"data".*"mine"/,
    );
  });

  it('throws on a name no family defines, so a typo fails loudly', () => {
    expect(() => defineChakraCatalog({id: 'x', excludeComponents: ['DataTabel']})).toThrow(/"DataTabel"/);
  });
});

describe('dateTime', () => {
  const INSTANT = '"2026-11-30T14:30:00.000Z"';
  const valueText = (def: ReturnType<typeof defineChakraCatalog>) => {
    const api = def.collections.flatMap(c => c.apis).find(a => a.name === 'DateTimeInput');
    const shape = (api?.schema as z.ZodObject<z.ZodRawShape>).shape;
    return [shape.value?.description ?? '', shape.min?.description ?? '', shape.max?.description ?? ''];
  };

  it('is "local" by default: a date and time has no zone', () => {
    const def = defineChakraCatalog({id: 'x'});
    expect(def.dateTime).toBe('local');
    expect(defineChakraCatalog({id: 'x', dateTime: 'local'}).instructions).toBe(def.instructions);
    expect(def.instructions).not.toContain(INSTANT);
    expect(valueText(def).join(' ')).not.toContain(INSTANT);
  });

  it('with "instant", describes a date and time as a UTC instant, in the props and in the instructions', () => {
    const def = defineChakraCatalog({id: 'x', dateTime: 'instant'});
    expect(def.dateTime).toBe('instant');
    expect(checkRules(def.collections.flatMap(c => c.apis))).toEqual([]);
    const [value, min, max] = valueText(def);
    expect(value).toContain(INSTANT);
    expect(min).toContain(INSTANT);
    expect(max).toContain(INSTANT);
    const lines = def.instructions.split('\n').filter(l => l.includes(INSTANT));
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/UTC instant/);
    // Every other component and line is the same as without it.
    const plain = defineChakraCatalog({id: 'x'});
    expect([...def.catalog.components.keys()]).toEqual([...plain.catalog.components.keys()]);
    expect(def.instructions.split('\n').filter(l => !l.includes(INSTANT))).toEqual(
      plain.instructions.split('\n').filter(l => !l.startsWith('- DateTimeInput:')),
    );
  });

  it('drops the instant line with DateTimeInput when it is excluded', () => {
    const def = defineChakraCatalog({id: 'x', dateTime: 'instant', excludeComponents: ['DateTimeInput']});
    expect(def.instructions).not.toContain(INSTANT);
  });
});

describe('rule primitives', () => {
  it('listOf accepts a literal array or a binding and nothing else', () => {
    const s = listOf(z.object({label: z.string()}));
    expect(s.safeParse([{label: 'a'}]).success).toBe(true);
    expect(s.safeParse({'@path': '/x'}).success).toBe(true);
    expect(s.safeParse('nope').success).toBe(false);
    expect(isListOf(s)).toBe(true);
    expect(isListOf(s.optional())).toBe(true);
    expect(isListOf(z.array(z.string()))).toBe(false);
  });

  it('defineInput adds the shared input props', () => {
    const api = defineInput('Probe', C.DynamicString, {}, 'd');
    expect(Object.keys((api.schema as z.ZodObject<z.ZodRawShape>).shape)).toEqual(
      expect.arrayContaining([
        'weight',
        'label',
        'value',
        'description',
        'disabled',
        '@checks',
        '@accessibility',
        'action',
      ]),
    );
    expect(api.schema.safeParse({value: 'x'}).success).toBe(false); // label required
    expect(isInputApi(api)).toBe(true);
    expect(isContainerApi(api)).toBe(false);
  });

  it('defineContainer adds the shared container props', () => {
    const api = defineContainer('Box', {}, 'd');
    expect(Object.keys((api.schema as z.ZodObject<z.ZodRawShape>).shape)).toEqual([
      'child',
      'title',
      'description',
      'actions',
      'visible',
      'weight',
    ]);
    expect(api.schema.safeParse({child: 'c'}).success).toBe(true);
    expect(api.schema.safeParse({}).success).toBe(false);
    expect(isContainerApi(api)).toBe(true);
  });
});
