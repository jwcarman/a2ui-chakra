import {describe, expect, it} from 'vitest';
import type {ReactCatalogComponent} from '@a2ui/react';
import {MessageProcessor, basicCatalog} from '@a2ui/web_core/v1_0';
import type {ProcessableMessagePayload} from '@a2ui/web_core/v1_0';
import {screen} from '@testing-library/react';
import {BASIC_CATALOG_ID, defineChakraCatalog} from '../src/catalog/index';
import {createBasicCatalog, createChakraCatalog} from '../src/index';
import {renderMessages, surface} from '../src/testing';

describe('createBasicCatalog', () => {
  it('renders the basic catalog id with one adapter per basic component', () => {
    const catalog = createBasicCatalog();
    expect(catalog.id).toBe(BASIC_CATALOG_ID);
    const names = [...catalog.components.keys()].sort();
    expect(names).toEqual([...basicCatalog.components.keys()].sort());
    expect(names).toHaveLength(18);
  });

  it('keeps the basic instructions and functions', () => {
    const catalog = createBasicCatalog();
    expect(catalog.instructions).toBe(basicCatalog.instructions);
    expect([...catalog.functions.keys()].sort()).toEqual([...basicCatalog.functions.keys()].sort());
  });

  it('is what renderMessages uses by default: Text with markdown', async () => {
    renderMessages(surface([{id: 'root', component: 'Text', text: 'Hello **there**'}]));
    const strong = await screen.findByText('there');
    expect(strong.tagName).toBe('STRONG');
    expect(strong.parentElement?.textContent).toContain('Hello there');
  });
});

describe('createChakraCatalog', () => {
  it("uses the definition's id and instructions, with no basic components", () => {
    const def = defineChakraCatalog({id: 'https://example.test/cc/v1'});
    const catalog = createChakraCatalog(def);
    expect(catalog.id).toBe(def.id);
    expect(catalog.instructions).toBe(def.instructions);
    expect([...catalog.components.keys()]).not.toContain('ChoicePicker');
  });

  it('can be registered beside the basic catalog', () => {
    const def = defineChakraCatalog({id: 'https://example.test/both/v1'});
    const processor = new MessageProcessor<ReactCatalogComponent>([createBasicCatalog(), createChakraCatalog(def)], () => undefined);
    processor.processMessages([
      {version: '1.0', createSurface: {surfaceId: 'basic', catalogId: BASIC_CATALOG_ID, components: [{id: 'root', component: 'ChoicePicker', options: [], value: []}]}},
      {version: '1.0', createSurface: {surfaceId: 'chakra', catalogId: def.id, components: [{id: 'root', component: 'Heading', text: 'Hi'}]}},
    ] as ProcessableMessagePayload);
    expect([...processor.model.surfacesMap.keys()]).toEqual(['basic', 'chakra']);
  });
});
