import {describe, expect, it} from 'vitest';
import {z} from 'zod';
import {BASIC_CATALOG_ID, defineCatalog} from '../src/catalog/index';
import {BASIC_IMPLEMENTATIONS} from '../src/basic/index';
import {createChakraCatalog} from '../src/index';

describe('createChakraCatalog', () => {
  it('defaults to the basic catalog with every basic implementation', () => {
    const catalog = createChakraCatalog();
    expect(catalog.id).toBe(BASIC_CATALOG_ID);
    expect(catalog.components.size).toBe(BASIC_IMPLEMENTATIONS.length);
  });

  it('throws when a collection component has no implementation', () => {
    const def = defineCatalog({id: 'x', collections: [{name: 'a', apis: [{name: 'Stat', schema: z.object({label: z.string()})}]}]});
    expect(() => createChakraCatalog(def, [])).toThrow('No implementation for "Stat" (collection "a")');
  });

  it.todo('renderMessages shows Text with markdown: Hello and <strong>there</strong> (Task 4)');
});
