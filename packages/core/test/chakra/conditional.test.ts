// @vitest-environment node
import {ResolvedBinding} from '@a2ui/web_core';
import {scrapeComponentBehavior} from '@a2ui/web_core/v1_0';
import {describe, expect, it} from 'vitest';
import {z} from 'zod';
import {TONE, conditional, isConditionalOf} from '../../src/catalog/index';
import {resolveChoice} from '../../src/index';

describe('conditional(TONE)', () => {
  const schema = conditional(TONE);

  it('accepts a value, or a list of if/then rules', () => {
    expect(schema.safeParse('error').success).toBe(true);
    expect(schema.safeParse([{if: {'@path': '/a'}, then: 'error'}]).success).toBe(true);
    expect(schema.safeParse([{then: 'success'}]).success).toBe(true);
  });

  it('rejects an empty list, a wrong value, a wrong then, and extra rule keys', () => {
    expect(schema.safeParse([]).success).toBe(false);
    expect(schema.safeParse('eror').success).toBe(false);
    expect(schema.safeParse([{if: true, then: 'red'}]).success).toBe(false);
    expect(schema.safeParse([{if: true, then: 'error', x: 1}]).success).toBe(false);
  });

  it('names the allowed values when a value is wrong', () => {
    const result = schema.safeParse('eror');
    expect(result.success).toBe(false);
    if (result.success) return;
    const message = result.error.issues.map(i => i.message).join('\n');
    expect(message).toContain('neutral, info, success, warning, error');
    expect(message).toContain('or a list of {"if", "then"} rules');
  });

  it('binds each rule\'s "if" as a dynamic boolean', () => {
    const behavior = scrapeComponentBehavior(z.object({tone: conditional(TONE)}));
    expect(behavior.type).toBe('OBJECT');
    if (behavior.type !== 'OBJECT') return;
    const tone = behavior.shape.tone;
    expect(tone?.type).toBe('ARRAY');
    if (tone?.type !== 'ARRAY') return;
    expect(tone.element.type).toBe('OBJECT');
    if (tone.element.type !== 'OBJECT') return;
    expect(tone.element.shape.if).toEqual({type: 'DYNAMIC', isBoolean: true});
  });
});

describe('resolveChoice', () => {
  it('skips a rule that is not an object', () => {
    expect(resolveChoice(['error'])).toBeUndefined();
    expect(resolveChoice([null])).toBeUndefined();
    expect(resolveChoice([null, {then: 'success'}])).toBe('success');
  });

  it('returns a value that is not a list as it is', () => {
    expect(resolveChoice('error')).toBe('error');
    expect(resolveChoice(undefined)).toBeUndefined();
  });

  it('returns the then of the first rule whose if is absent or true', () => {
    expect(resolveChoice([{if: false, then: 'error'}, {then: 'success'}])).toBe('success');
    expect(
      resolveChoice([
        {if: true, then: 'error'},
        {if: true, then: 'warning'},
      ]),
    ).toBe('error');
  });

  it('returns undefined when no rule matches', () => {
    expect(resolveChoice([{if: false, then: 'error'}])).toBeUndefined();
  });

  it('reads an if wrapped in a ResolvedBinding', () => {
    expect(resolveChoice([{if: new ResolvedBinding(true), then: 'error'}])).toBe('error');
    expect(resolveChoice([{if: new ResolvedBinding(false), then: 'error'}])).toBeUndefined();
  });
});

describe('isConditionalOf', () => {
  it('recognises the conditional through .optional() and .describe()', () => {
    expect(isConditionalOf(conditional(TONE).optional().describe('x'), TONE)).toBe(true);
  });

  it('does not recognise a conditional over a fresh enum with the same values, or a plain enum', () => {
    expect(isConditionalOf(conditional(z.enum([...TONE.options])), TONE)).toBe(false);
    expect(isConditionalOf(TONE, TONE)).toBe(false);
  });
});
