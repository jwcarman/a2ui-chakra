import {describe, expect, it} from 'vitest';
import {z} from 'zod';
import {BASIC_CATALOG_ID, defineCatalog} from '../src/catalog/index';
import {basicCatalog} from '@a2ui/web_core/v1_0';
import {screen} from '@testing-library/react';
import {createChakraCatalog} from '../src/index';
import {renderMessages, surface} from '../src/testing';

describe('createChakraCatalog', () => {
  it('defaults to the basic catalog with every basic implementation', () => {
    const catalog = createChakraCatalog();
    expect(catalog.id).toBe(BASIC_CATALOG_ID);
    const names = [...catalog.components.keys()].sort();
    expect(names).toEqual([...basicCatalog.components.keys()].sort());
    expect(names).toHaveLength(18);
  });

  it('keeps the basic instructions, with or without a definition', () => {
    expect(createChakraCatalog().instructions).toBe(basicCatalog.instructions);
    const def = defineCatalog({id: 'x', collections: []});
    expect(createChakraCatalog(def).instructions).toBe(def.instructions);
    expect(def.instructions).toContain('Catalog Guidelines');
  });

  it('throws when a collection component has no implementation', () => {
    const def = defineCatalog({id: 'x', collections: [{name: 'a', apis: [{name: 'Stat', schema: z.object({label: z.string()})}]}]});
    expect(() => createChakraCatalog(def, [])).toThrow('No implementation for "Stat" (collection "a")');
  });

  it('renders Text with markdown', async () => {
    renderMessages(surface([{id: 'root', component: 'Text', text: 'Hello **there**'}]));
    const strong = await screen.findByText('there');
    expect(strong.tagName).toBe('STRONG');
    expect(strong.parentElement?.textContent).toContain('Hello there');
  });
});
