// @vitest-environment node
import {describe, expect, it} from 'vitest';
import {z} from 'zod';
import {basicCatalog, CommonSchemas as C} from '@a2ui/web_core/v1_0';
import {ALL_FAMILIES, CONVENTIONS, FAMILIES, defineChakraCatalog, defineContainer, defineInput, listOf} from '../../src/catalog/index';
import {isContainerApi, isInputApi, isListOf} from '../../src/catalog/chakra/rules';

const probe = (name: string) => ({name, schema: z.object({label: z.string()})});

describe('defineChakraCatalog', () => {
  it('builds a catalog with no basic components', () => {
    const def = defineChakraCatalog({id: 'x', exclude: ALL_FAMILIES});
    expect([...def.catalog.components.keys()]).toEqual([]);
    expect([...def.catalog.functions.keys()]).toEqual([...basicCatalog.functions.keys()]);
  });

  it('starts its instructions with the conventions, then one paragraph per included family', () => {
    const def = defineChakraCatalog({id: 'x', exclude: ['overlays']});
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
    expect(FAMILIES.overlays.instructions).toMatch(/leave the trigger Button's action out/);
    expect(FAMILIES.inputs.instructions).toMatch(/leave an input's action out/);
  });

  it('throws naming both owners when an extension redefines a family component', () => {
    const saved = FAMILIES.status.apis;
    FAMILIES.status.apis = [probe('Badge')];
    try {
      expect(() => defineChakraCatalog({id: 'x', extensions: [{name: 'mine', apis: [probe('Badge')]}]})).toThrow(/"Badge".*"status".*"mine"/);
    } finally {
      FAMILIES.status.apis = saved;
    }
  });

  it('combines every family and extension validator', () => {
    const saved = FAMILIES.data.validate;
    FAMILIES.data.validate = () => ['from data'];
    try {
      const def = defineChakraCatalog({id: 'x', extensions: [{name: 'mine', apis: [probe('Mine')], validate: () => ['from mine']}]});
      expect(def.validate([], {})).toEqual(['from data', 'from mine']);
    } finally {
      FAMILIES.data.validate = saved;
    }
  });
});

describe('exclude', () => {
  it('leaves an excluded family out of components, instructions and validation', () => {
    const saved = {...FAMILIES.overlays};
    FAMILIES.overlays.apis = [probe('Dialog')];
    FAMILIES.overlays.instructions = 'Dialog opens over the page.';
    FAMILIES.overlays.validate = () => ['from overlays'];
    try {
      const without = defineChakraCatalog({id: 'x', exclude: ['overlays']});
      expect([...without.catalog.components.keys()]).not.toContain('Dialog');
      expect(without.instructions).not.toContain('Dialog opens');
      expect(without.validate([], {})).toEqual([]);
      const withIt = defineChakraCatalog({id: 'x'});
      expect([...withIt.catalog.components.keys()]).toContain('Dialog');
      expect(withIt.instructions.indexOf('Dialog opens over the page.')).toBeGreaterThan(CONVENTIONS.length);
      expect(withIt.validate([], {})).toEqual(['from overlays']);
    } finally {
      Object.assign(FAMILIES.overlays, saved);
      delete FAMILIES.overlays.validate; // `saved` has no validate key, so assign would leave the test's one behind
    }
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
      expect.arrayContaining(['weight', 'label', 'value', 'description', 'disabled', '@checks', '@accessibility', 'action']),
    );
    expect(api.schema.safeParse({value: 'x'}).success).toBe(false); // label required
    expect(isInputApi(api)).toBe(true);
    expect(isContainerApi(api)).toBe(false);
  });

  it('defineContainer adds the shared container props', () => {
    const api = defineContainer('Box', {}, 'd');
    expect(Object.keys((api.schema as z.ZodObject<z.ZodRawShape>).shape)).toEqual(['child', 'title', 'description', 'actions', 'weight']);
    expect(api.schema.safeParse({child: 'c'}).success).toBe(true);
    expect(api.schema.safeParse({}).success).toBe(false);
    expect(isContainerApi(api)).toBe(true);
  });
});
