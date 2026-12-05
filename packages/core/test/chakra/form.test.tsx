import {afterEach, describe, expect, it} from 'vitest';
import {cleanup, screen, waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {FAMILIES, defineChakraCatalog} from '../../src/catalog/index';
import {isContainerApi} from '../../src/catalog/chakra/rules';
import type {A2uiComponent} from '../../src/catalog/index';
import {createChakraCatalog} from '../../src/create-catalog';
import './resize-observer';
import {checkRules, renderMessages, surface} from '../../src/testing';

// Form is a real <form> whose named Button is its default: Enter in a single-line field presses that Button, as HTML's
// implicit submission does. The press is the Button's own, so its action and its @checks apply unchanged.

afterEach(cleanup);

const ID = 'https://example.test/chakra/form/v1';
const def = defineChakraCatalog({id: ID});
const catalog = createChakraCatalog(def);
const mount = (components: A2uiComponent[], model: Record<string, unknown> = {}) => renderMessages(surface(components, model, ID), {catalog});

const save = {event: {name: 'save', context: {title: {'@path': '/title'}}}};
const cancel = {event: {name: 'cancel'}};

/** A Form with one field, Cancel ahead of Save in its actions, and Save as its submit. */
const form = (field: Record<string, unknown> = {}, extra: Record<string, unknown> = {}): A2uiComponent[] => [
  {id: 'root', component: 'Form', submit: 'save', child: 'field', actions: ['cancel', 'save'], title: 'New item', ...extra},
  {id: 'field', component: 'TextField', label: 'Title', value: {'@path': '/title'}, ...field},
  {id: 'cancel', component: 'Button', label: 'Cancel', action: cancel},
  {id: 'save', component: 'Button', label: 'Save', variant: 'solid', action: save},
];

describe('Form in the catalog', () => {
  it('is in the inputs family, built with defineContainer, and passes the rules', () => {
    const api = FAMILIES.inputs.apis.find(a => a.name === 'Form');
    expect(api).toBeDefined();
    expect(isContainerApi(api!)).toBe(true);
    expect(checkRules([api!])).toEqual([]);
  });

  it('requires submit, the id of its default Button, ahead of child', () => {
    const api = FAMILIES.inputs.apis.find(a => a.name === 'Form')!;
    expect(api.schema.safeParse({child: 'field'}).success).toBe(false);
    expect(api.schema.safeParse({submit: 'save', child: 'field'}).success).toBe(true);
    expect(Object.keys((api.schema as unknown as {shape: Record<string, unknown>}).shape).slice(0, 2)).toEqual(['submit', 'child']);
  });

  it('is named in the inputs guidance', () => {
    expect(FAMILIES.inputs.instructions).toContain('Form');
  });
});

describe('Form', () => {
  it('renders a form holding its title, child and actions', () => {
    mount(form(), {title: ''});
    const element = screen.getByRole('textbox', {name: 'Title'}).closest('form');
    expect(element).not.toBeNull();
    expect(element!.textContent).toContain('New item');
    expect(element!.contains(screen.getByRole('button', {name: 'Save'}))).toBe(true);
  });

  it('makes only the submit Button a submit button', () => {
    mount(form(), {title: ''});
    expect(screen.getByRole('button', {name: 'Save'}).getAttribute('type')).toBe('submit');
    expect(screen.getByRole('button', {name: 'Cancel'}).getAttribute('type')).toBe('button');
  });

  it('presses the submit Button on Enter in a single-line field, sending its action once', async () => {
    const {actions} = mount(form(), {title: ''});
    await userEvent.type(screen.getByRole('textbox', {name: 'Title'}), 'Lunch{Enter}');
    await waitFor(() => expect(actions).toHaveLength(1));
    expect(actions[0]).toMatchObject({name: 'save', context: {title: 'Lunch'}});
  });

  it('sends the action once when the submit Button is clicked', async () => {
    const {actions} = mount(form(), {title: 'Lunch'});
    await userEvent.click(screen.getByRole('button', {name: 'Save'}));
    await waitFor(() => expect(actions).toHaveLength(1));
    expect(actions[0]).toMatchObject({name: 'save'});
  });

  it('does not submit on Enter in a multiline field, which takes the new line', async () => {
    const {actions, processor} = mount(form({type: 'multiline'}), {title: ''});
    await userEvent.type(screen.getByRole('textbox', {name: 'Title'}), 'a{Enter}b');
    expect(processor.model.surfacesMap.get('s1')!.dataModel.get('/title')).toBe('a\nb');
    expect(actions).toEqual([]);
  });

  it('does not submit on Enter in a Select', async () => {
    const {actions} = mount(
      [
        {id: 'root', component: 'Form', submit: 'save', child: 'size', actions: ['save']},
        {id: 'size', component: 'Select', label: 'Size', value: {'@path': '/size'}, options: [{label: 'Small', value: 'sm'}]},
        {id: 'save', component: 'Button', label: 'Save', action: save},
      ],
      {size: ''},
    );
    screen.getByRole('combobox', {name: 'Size'}).focus();
    await userEvent.keyboard('{Enter}');
    expect(actions).toEqual([]);
  });

  it('adds a tag on Enter in a TagsInput without submitting', async () => {
    const {actions, processor} = mount(
      [
        {id: 'root', component: 'Form', submit: 'save', child: 'tags', actions: ['save']},
        {id: 'tags', component: 'TagsInput', label: 'Tags', value: {'@path': '/tags'}},
        {id: 'save', component: 'Button', label: 'Save', action: save},
      ],
      {tags: []},
    );
    await userEvent.type(screen.getByLabelText('Tags'), 'urgent{Enter}');
    await waitFor(() => expect(processor.model.surfacesMap.get('s1')!.dataModel.get('/tags')).toEqual(['urgent']));
    expect(actions).toEqual([]);
  });

  it('sends nothing on Enter while the submit Button\'s @checks fail', async () => {
    const required = [{condition: {'@call': 'required', args: {value: {'@path': '/title'}}}, message: 'Give it a title.'}];
    const components = form();
    const withChecks = components.map(c => (c.id === 'save' ? {...c, '@checks': required} : c));
    const {actions} = mount(withChecks, {title: ''});
    screen.getByRole('textbox', {name: 'Title'}).focus();
    await userEvent.keyboard('{Enter}');
    expect(actions).toEqual([]);
  });

  it('sends nothing on Enter while its submit Button is hidden', async () => {
    const {actions} = mount(form().map(c => (c.id === 'save' ? {...c, visible: false} : c)), {title: ''});
    await userEvent.type(screen.getByRole('textbox', {name: 'Title'}), 'Lunch{Enter}');
    await new Promise(resolve => setTimeout(resolve, 20));
    expect(actions).toEqual([]);
  });

  it('works as the content of a Dialog', async () => {
    const {actions} = mount(
      [
        {id: 'root', component: 'Dialog', trigger: 'open', title: 'New item', child: 'form', open: {'@path': '/ui/new'}},
        {id: 'open', component: 'Button', label: 'Add'},
        ...form().map(c => (c.id === 'root' ? {...c, id: 'form', title: undefined} : c)),
      ],
      {title: '', ui: {new: false}},
    );
    await userEvent.click(screen.getByRole('button', {name: 'Add'}));
    await userEvent.type(await screen.findByRole('textbox', {name: 'Title'}), 'Lunch{Enter}');
    await waitFor(() => expect(actions).toHaveLength(1));
    expect(actions[0]).toMatchObject({name: 'save', context: {title: 'Lunch'}});
  });
});

describe('Form validation', () => {
  const check = (components: A2uiComponent[]) => def.validate(components, {});

  it('accepts a submit that names a Button in the surface', () => {
    expect(check(form())).toEqual([]);
  });

  it('reports a submit that names no component', () => {
    expect(check(form({}, {submit: 'sav'}))).toEqual([expect.stringContaining('Form "root"')]);
  });

  it('accepts a submit Button anywhere under the Form\'s child', () => {
    const nested: A2uiComponent[] = [
      {id: 'root', component: 'Form', submit: 'save', child: 'body'},
      {id: 'body', component: 'Column', children: ['field', 'row']},
      {id: 'field', component: 'TextField', label: 'Title', value: {'@path': '/title'}},
      {id: 'row', component: 'Row', children: ['save']},
      {id: 'save', component: 'Button', label: 'Save', action: save},
    ];
    expect(check(nested)).toEqual([]);
  });

  it('reports a submit Button outside the Form, such as in its Dialog\'s actions, where Enter cannot reach it', () => {
    const outside: A2uiComponent[] = [
      {id: 'root', component: 'Dialog', trigger: 'open', title: 'New item', child: 'form', actions: ['save']},
      {id: 'open', component: 'Button', label: 'Add'},
      {id: 'form', component: 'Form', submit: 'save', child: 'field'},
      {id: 'field', component: 'TextField', label: 'Title', value: {'@path': '/title'}},
      {id: 'save', component: 'Button', label: 'Save', action: save},
    ];
    expect(check(outside)).toEqual([expect.stringMatching(/Form "form" submits with "save", which is not inside it/)]);
  });

  it('reports a submit that names something other than a Button', () => {
    expect(check(form({}, {submit: 'field'}))).toEqual([expect.stringContaining('not a Button')]);
  });
});
