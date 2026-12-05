import {describe, expect, it} from 'vitest';
import {z} from 'zod';
import {createComponentImplementation} from '@a2ui/react';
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
    const processor = new MessageProcessor<ReactCatalogComponent>(
      [createBasicCatalog(), createChakraCatalog(def)],
      () => undefined,
    );
    processor.processMessages([
      {
        version: '1.0',
        createSurface: {
          surfaceId: 'basic',
          catalogId: BASIC_CATALOG_ID,
          components: [{id: 'root', component: 'ChoicePicker', options: [], value: []}],
        },
      },
      {
        version: '1.0',
        createSurface: {
          surfaceId: 'chakra',
          catalogId: def.id,
          components: [{id: 'root', component: 'Heading', text: 'Hi'}],
        },
      },
    ] as ProcessableMessagePayload);
    expect([...processor.model.surfacesMap.keys()]).toEqual(['basic', 'chakra']);
  });
});

describe('createChakraCatalog called twice', () => {
  it('hands out the same implementation objects, so a renderer that caches by implementation registers each once', () => {
    const def = defineChakraCatalog({id: 'x'});
    expect(createChakraCatalog(def).components.get('Button')).toBe(createChakraCatalog(def).components.get('Button'));
    expect(createBasicCatalog().components.get('Button')).toBe(createBasicCatalog().components.get('Button'));
  });
});

describe('createChakraCatalog with an implementation that has no node view', () => {
  it('throws naming it, since its node and visible could not be applied', () => {
    const NoteApi = {
      name: 'Note',
      schema: z
        .object({text: z.string().describe('The note.')})
        .strict()
        .describe('A note.'),
    };
    const Note = {...createComponentImplementation(NoteApi, () => null), view: undefined};
    const def = defineChakraCatalog({id: 'x', extensions: [{name: 'notes', apis: [NoteApi]}]});
    expect(() => createChakraCatalog(def, [{name: 'notes', implementations: [Note]}])).toThrow(
      /Note has no node view: build it with createComponentImplementation/,
    );
  });
});

describe('createChakraCatalog with a component excluded', () => {
  it("renders an extension's own component in place of the excluded one", () => {
    const MyTableApi = {name: 'DataTable', schema: z.object({caption: z.string()}).strict().describe('My own table.')};
    const MyTable = createComponentImplementation(MyTableApi, ({props}) => <p>my table: {String(props.caption)}</p>);
    const def = defineChakraCatalog({
      id: 'https://example.test/own-table/v1',
      excludeComponents: ['DataTable'],
      extensions: [{name: 'mine', apis: [MyTableApi]}],
    });
    const catalog = createChakraCatalog(def, [{name: 'mine', implementations: [MyTable]}]);
    renderMessages(surface([{id: 'root', component: 'DataTable', caption: 'Orders'}], {}, def.id), {catalog});
    expect(screen.getByText('my table: Orders')).toBeTruthy();
  });
});
