import {afterEach, describe, expect, it} from 'vitest';
import {act, cleanup, screen} from '@testing-library/react';
import {z} from 'zod';
import {createComponentImplementation} from '@a2ui/react';
import {ALL_FAMILIES, COMMON, FAMILIES, defineChakraCatalog} from '../../src/catalog/index';
import type {A2uiComponent} from '../../src/catalog/index';
import {isSharedVisible} from '../../src/catalog/chakra/rules';
import {createChakraCatalog} from '../../src/create-catalog';
import './resize-observer';
import {checkRules, renderMessages, surface} from '../../src/testing';

// Every component takes `visible`: false leaves it out of the screen, as if it were not in the surface, while its data
// stays in the data model. Bound to a path or a function call, it follows the data.

afterEach(cleanup);

const ID = 'https://example.test/chakra/visible/v1';
const catalog = createChakraCatalog(defineChakraCatalog({id: ID}));
const mount = (components: A2uiComponent[], model: Record<string, unknown> = {}) =>
  renderMessages(surface(components, model, ID), {catalog});

type Processor = ReturnType<typeof renderMessages>['processor'];
const set = (processor: Processor, path: string, value: unknown) =>
  act(async () => {
    processor.model.surfacesMap.get('s1')!.dataModel.set(path, value);
  });

const twoTexts = (visible: unknown): A2uiComponent[] => [
  {id: 'root', component: 'Column', children: ['shown', 'maybe']},
  {id: 'shown', component: 'Text', text: 'Always here'},
  {id: 'maybe', component: 'Text', text: 'Sometimes here', visible},
];

describe('the shared visible prop', () => {
  const shapeOf = (schema: z.ZodTypeAny) => (schema as z.ZodObject<z.ZodRawShape>).shape;

  it.each(ALL_FAMILIES)('is on every %s component, optional, just before weight', family => {
    for (const api of FAMILIES[family].apis) {
      const keys = Object.keys(shapeOf(api.schema));
      expect(keys.slice(-2), api.name).toEqual(['visible', 'weight']);
      expect(isSharedVisible(shapeOf(api.schema).visible!), api.name).toBe(true);
      expect(shapeOf(api.schema).visible!.isOptional(), api.name).toBe(true);
    }
  });

  it('is part of COMMON', () => {
    expect(Object.keys(COMMON)).toEqual(['visible', 'weight']);
  });

  it('is a rule: missing, not shared, or out of place is reported', () => {
    const missing = {
      name: 'Missing',
      schema: z
        .object({label: z.string().describe('A label.'), weight: COMMON.weight})
        .strict()
        .describe('Probe.'),
    };
    expect(checkRules([missing])).toContain('Missing: the component needs the shared "visible"');
    const own = {
      name: 'Own',
      schema: z
        .object({
          label: z.string().describe('A label.'),
          visible: z.boolean().optional().describe('Mine.'),
          weight: COMMON.weight,
        })
        .strict()
        .describe('Probe.'),
    };
    expect(checkRules([own])).toContain('Own: "visible" is not the shared visible');
    const misplaced = {
      name: 'Misplaced',
      schema: z
        .object({visible: COMMON.visible, label: z.string().optional().describe('A label.'), weight: COMMON.weight})
        .strict()
        .describe('Probe.'),
    };
    expect(checkRules([misplaced])).toContain('Misplaced: "visible" must come just before "weight"');
  });

  it('is explained once, in the conventions', () => {
    const def = defineChakraCatalog({id: ID});
    expect(def.instructions.split('\n')[0]).toContain('visible');
  });
});

describe('visible', () => {
  // Text renders its markdown asynchronously, so each check first waits for the text that is always shown.
  it('leaves a component out when false, and shows it when true or left out', async () => {
    mount(twoTexts(false));
    expect(await screen.findByText('Always here')).toBeTruthy();
    expect(screen.queryByText('Sometimes here')).toBeNull();
    cleanup();
    mount(twoTexts(true));
    expect(await screen.findByText('Sometimes here')).toBeTruthy();
    cleanup();
    mount(twoTexts(undefined));
    expect(await screen.findByText('Sometimes here')).toBeTruthy();
  });

  it('follows a bound path as it changes, and hides while the path holds nothing', async () => {
    const {processor} = mount(twoTexts({'@path': '/show'}));
    expect(await screen.findByText('Always here')).toBeTruthy();
    expect(screen.queryByText('Sometimes here')).toBeNull();
    await set(processor, '/show', true);
    expect(await screen.findByText('Sometimes here')).toBeTruthy();
    await set(processor, '/show', false);
    expect(screen.queryByText('Sometimes here')).toBeNull();
  });

  it('follows a function call, such as not', async () => {
    const {processor} = mount(twoTexts({'@call': 'not', args: {value: {'@path': '/shipped'}}}), {shipped: false});
    expect(await screen.findByText('Sometimes here')).toBeTruthy();
    await set(processor, '/shipped', true);
    expect(screen.queryByText('Sometimes here')).toBeNull();
  });

  it('hides a container with everything in it', () => {
    mount(
      [
        {id: 'root', component: 'Card', title: 'Order', child: 'body', visible: false},
        {id: 'body', component: 'Text', text: 'Inside the card'},
      ],
      {},
    );
    expect(screen.queryByText('Order')).toBeNull();
    expect(screen.queryByText('Inside the card')).toBeNull();
  });

  it('leaves no space in a Row for a hidden weighted child', async () => {
    const {container} = mount([
      {id: 'root', component: 'Row', children: ['a', 'b']},
      {id: 'a', component: 'Text', text: 'A', weight: 1, visible: false},
      {id: 'b', component: 'Text', text: 'B', weight: 1},
    ]);
    const row = (await screen.findByText('B')).closest('[class*="chakra-stack"], div')!.parentElement!;
    expect(screen.queryByText('A')).toBeNull();
    expect(row.querySelectorAll(':scope > *')).toHaveLength(1);
    expect(container.textContent?.trim()).toBe('B');
  });

  it("keeps a hidden input's value in the data model, and a hidden Button cannot be pressed", async () => {
    const {processor} = mount(
      [
        {id: 'root', component: 'Column', children: ['name', 'save']},
        {id: 'name', component: 'TextField', label: 'Name', value: {'@path': '/name'}, visible: false},
        {
          id: 'save',
          component: 'Button',
          label: 'Save',
          action: {event: {name: 'save'}},
          visible: {'@path': '/canSave'},
        },
      ],
      {name: 'Ada', canSave: false},
    );
    expect(screen.queryByLabelText('Name')).toBeNull();
    expect(screen.queryByRole('button', {name: 'Save'})).toBeNull();
    expect(processor.model.surfacesMap.get('s1')!.dataModel.get('/name')).toBe('Ada');
    await set(processor, '/canSave', true);
    expect(screen.getByRole('button', {name: 'Save'})).toBeTruthy();
  });

  it('works for an extension component built with COMMON', () => {
    const NoteApi = {
      name: 'Note',
      schema: z
        .object({text: z.string().describe('The note.'), ...COMMON})
        .strict()
        .describe('A note.'),
    };
    const Note = createComponentImplementation(NoteApi, ({props}) => <p>{String(props.text)}</p>);
    const def = defineChakraCatalog({id: ID, extensions: [{name: 'notes', apis: [NoteApi]}]});
    const notes = createChakraCatalog(def, [{name: 'notes', implementations: [Note]}]);
    renderMessages(
      surface(
        [
          {id: 'root', component: 'Column', children: ['a', 'b']},
          {id: 'a', component: 'Note', text: 'kept'},
          {id: 'b', component: 'Note', text: 'gone', visible: false},
        ],
        {},
        ID,
      ),
      {catalog: notes},
    );
    expect(screen.getByText('kept')).toBeTruthy();
    expect(screen.queryByText('gone')).toBeNull();
  });
});
