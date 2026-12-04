// @vitest-environment node
import {describe, expect, it} from 'vitest';
import {z} from 'zod';
import {CommonSchemas as C} from '@a2ui/web_core/v1_0';
import {COMMON, FORMAT, ORIENTATION, SIZE, TONE, WEIGHT, defineContainer, defineInput, listOf} from '../../src/catalog/index';
import {checkRules} from '../../src/rules';

const api = (name: string, shape: z.ZodRawShape, describe: string | null = 'A probe component.') => {
  const schema = z.object({...shape, ...COMMON}).strict();
  return {name, schema: describe === null ? schema : schema.describe(describe)};
};
const text = C.DynamicString.describe('Some text.');

describe('checkRules', () => {
  it('passes an API built only from the shared primitives', () => {
    const apis = [
      defineInput('Probe', C.DynamicString.describe('The value.'), {size: SIZE.optional().describe('Size.')}, 'A probe input.'),
      api('Text', {text, tone: TONE.optional().describe('Tone.')}),
      api('Table', {title: text, data: listOf(z.object({a: z.string()})).describe('Rows.'), format: FORMAT.optional().describe('Format.')}),
    ];
    expect(checkRules(apis)).toEqual([]);
  });

  it('flags an input without a label', () => {
    const broken = api('Probe', {value: text, description: text, '@checks': z.array(C.CheckRule).optional().describe('Checks.'), '@accessibility': C.AccessibilityAttributes.optional().describe('Accessibility.'), action: C.Action.optional().describe('Action.')});
    expect(checkRules([broken])).toEqual([expect.stringContaining('label')]);
  });

  it('flags an input without checks or accessibility', () => {
    const broken = api('Probe', {label: text, value: text, '@checks': z.array(C.CheckRule).optional().describe('Checks.')});
    expect(checkRules([broken]).join('\n')).toContain('@accessibility');
  });

  it('accepts @checks on a component that is not an input, such as a submit button that waits for valid fields', () => {
    const submit = api('Submit', {label: text, '@checks': z.array(C.CheckRule).optional().describe('Checks.')});
    expect(checkRules([submit])).toEqual([]);
  });

  it('flags a tone that is a fresh enum, even with the same values', () => {
    const broken = api('Probe', {tone: z.enum(['neutral', 'info', 'success', 'warning', 'error']).optional().describe('Tone.')});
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
    expect(checkRules([api('Probe', {a: z.string().describe('Rows from the sql query.')})])).toEqual([expect.stringContaining('wording')]);
  });

  describe.each([
    ['tone', TONE],
    ['size', SIZE],
    ['gap', SIZE],
    ['format', FORMAT],
    ['orientation', ORIENTATION],
  ])('the shared %s enum', (prop, shared) => {
    const values = [...shared.options] as [string, ...string[]];
    it('flags a fresh enum with the same values', () => {
      expect(checkRules([api('Probe', {[prop]: z.enum(values).optional().describe('P.')})])).toEqual([expect.stringContaining(prop)]);
    });
    it('flags a fresh enum built from the shared options array itself', () => {
      expect(checkRules([api('Probe', {[prop]: z.enum(shared.options as [string, ...string[]]).describe('P.')})])).toEqual([expect.stringContaining(prop)]);
    });
    it('accepts the shared enum in either wrapper order', () => {
      expect(checkRules([api('Probe', {[prop]: shared.optional().describe('P.')})])).toEqual([]);
      expect(checkRules([api('Probe', {[prop]: shared.describe('P.').optional()})])).toEqual([]);
      expect(checkRules([api('Probe', {[prop]: shared.describe('P.')})])).toEqual([]);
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
      expect(checkRules([broken])).toEqual(['Probe: required "data" follows optional "title"; required props come first']);
    });
    it('accepts required props first and optional ones after', () => {
      expect(checkRules([api('Probe', {data: listOf(z.object({a: z.string()})).describe('Rows.'), title: text.optional()})])).toEqual([]);
    });
    it('defineInput puts a required extra right after value, and optional extras after action', () => {
      const probe = defineInput('Probe', text, {min: z.number().optional().describe('Min.'), max: z.number().describe('Max.')}, 'A probe input.');
      expect(Object.keys(probe.schema.shape)).toEqual(['label', 'value', 'max', 'description', 'disabled', '@checks', '@accessibility', 'action', 'min', 'weight']);
      expect(checkRules([probe])).toEqual([]);
    });
    it('defineContainer puts required extras, then child, before its optional props', () => {
      const probe = defineContainer('Probe', {trigger: C.ComponentId.describe('Trigger.'), placement: text.optional()}, 'A probe container.');
      expect(Object.keys(probe.schema.shape)).toEqual(['trigger', 'child', 'title', 'description', 'actions', 'placement', 'weight']);
      expect(checkRules([probe])).toEqual([]);
    });
  });

  describe('the shared weight', () => {
    const bare = (shape: z.ZodRawShape) => ({name: 'Probe', schema: z.object(shape).strict().describe('A probe component.')});
    it('flags a component without weight', () => {
      expect(checkRules([bare({title: text})])).toEqual([expect.stringContaining('weight')]);
    });
    it('flags a fresh z.number() weight', () => {
      expect(checkRules([bare({weight: z.number().positive().optional().describe('W.')})])).toEqual([expect.stringContaining('not the shared weight')]);
    });
    it('flags a weight that is not the last prop, since positional calls would fill it first', () => {
      expect(checkRules([bare({weight: WEIGHT, title: text})])).toEqual([expect.stringContaining('"weight" must be the last prop')]);
    });
    it('accepts the shared weight in either wrapper order', () => {
      expect(checkRules([bare({weight: WEIGHT})])).toEqual([]);
      expect(checkRules([bare({weight: WEIGHT.describe('W.')})])).toEqual([]);
    });
    it('accepts only positive numbers', () => {
      expect(WEIGHT.safeParse(2).success).toBe(true);
      expect(WEIGHT.safeParse(0).success).toBe(false);
      expect(WEIGHT.safeParse('1').success).toBe(false);
      expect(WEIGHT.safeParse(undefined).success).toBe(true);
    });
  });
});
