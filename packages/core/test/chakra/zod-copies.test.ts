import {createRequire} from 'node:module';
import {describe, expect, it} from 'vitest';
import {z} from 'zod';
import {CommonSchemas as C} from '@a2ui/web_core/v1_0';
import {checkRules} from '../../src/testing';
import {COMMON, isListOf, listOf, unwrapSchema} from '../../src/catalog/chakra/rules';
import {iconNamesFrom} from '../../src/catalog/chakra/text';

// An app on zod 4 gets one zod 3 under @a2ui/web_core and another under this package, and builds its own extension
// schemas with a third. zod's CommonJS build is a separate copy of the same classes, so it stands in for the others.
const other = (createRequire(import.meta.url)('zod') as typeof import('zod')).z;

describe('schemas from another copy of zod', () => {
  it('is a real second copy', () => {
    expect(other.object({}) instanceof z.ZodObject).toBe(false);
  });

  it('reads the icon names from an Icon schema built with another copy', () => {
    const icon = other.object({name: other.union([other.enum(['home', 'star']), other.string()])});
    expect(iconNamesFrom(icon).options).toEqual(['home', 'star']);
  });

  it('strips optional, nullable and default from another copy', () => {
    const inner = other.number();
    expect(unwrapSchema(inner.optional().nullable().default(1) as never)).toBe(inner);
  });

  it('knows a list built with another copy around the shared binding', () => {
    expect(isListOf(other.union([other.array(other.string()), C.DataBinding]) as never)).toBe(true);
  });

  it('checks an extension API built with another copy as it checks one built with this copy', () => {
    const api = (zod: typeof z) => ({
      name: 'Tag',
      schema: zod
        .object({
          label: zod.string().optional().describe('The text.'),
          tone: zod.string().describe('A required prop after an optional one.'),
          items: listOf(zod.object({id: zod.string().describe('An id.')})).describe('The items.'),
          ...COMMON,
        })
        .strict()
        .describe('A tag.'),
    });
    const mine = checkRules([api(z)]);
    expect(mine.length).toBeGreaterThan(0);
    expect(checkRules([api(other) as never])).toEqual(mine);
  });
});
