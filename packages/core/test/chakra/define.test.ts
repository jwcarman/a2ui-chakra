// @vitest-environment node
import {describe, expect, it} from 'vitest';
import {z} from 'zod';
import {basicCatalog, CommonSchemas as C} from '@a2ui/web_core/v1_0';
import {ALL_FAMILIES, CONVENTIONS, FAMILIES, defineChakraCatalog, defineContainer, defineInput, isContainerApi, isInputApi, isListOf, listOf} from '../../src/catalog/index';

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
      expect.arrayContaining(['label', 'value', 'description', 'disabled', '@checks', '@accessibility', 'action']),
    );
    expect(api.schema.safeParse({value: 'x'}).success).toBe(false); // label required
    expect(isInputApi(api)).toBe(true);
    expect(isContainerApi(api)).toBe(false);
  });

  it('defineContainer adds the shared container props', () => {
    const api = defineContainer('Box', {}, 'd');
    expect(Object.keys((api.schema as z.ZodObject<z.ZodRawShape>).shape)).toEqual(['title', 'description', 'child', 'actions']);
    expect(api.schema.safeParse({child: 'c'}).success).toBe(true);
    expect(api.schema.safeParse({}).success).toBe(false);
    expect(isContainerApi(api)).toBe(true);
  });
});
