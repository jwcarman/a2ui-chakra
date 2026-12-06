import {afterEach, describe, expect, it} from 'vitest';
import {act, cleanup, screen, waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {FAMILIES, defineChakraCatalog} from '../../src/catalog/index';
import {isContainerApi} from '../../src/catalog/chakra/rules';
import type {A2uiComponent} from '../../src/catalog/index';
import {createChakraCatalog} from '../../src/create-catalog';
import './resize-observer';
import {checkRules, renderMessages, surface} from '../../src/testing';
import {FormExtraActionsContext} from '../../src/chakra/index';
import {probeExtension, probeImplementations} from './probe-input';

// Form is a real <form> whose named Button is its default: Enter in a single-line field presses that Button, as HTML's
// implicit submission does. The press is the Button's own, so its action and its @checks apply unchanged.

afterEach(cleanup);

const ID = 'https://example.test/chakra/form/v1';
const def = defineChakraCatalog({id: ID});
const catalog = createChakraCatalog(def);
const mount = (components: A2uiComponent[], model: Record<string, unknown> = {}) =>
  renderMessages(surface(components, model, ID), {catalog});

const save = {event: {name: 'save', context: {title: {'@path': '/title'}}}};
const cancel = {event: {name: 'cancel'}};

/** A Form with one field, Cancel ahead of Save in its actions, and Save as its submit. */
const form = (field: Record<string, unknown> = {}, extra: Record<string, unknown> = {}): A2uiComponent[] => [
  {
    id: 'root',
    component: 'Form',
    submit: 'save',
    child: 'field',
    actions: ['cancel', 'save'],
    title: 'New item',
    ...extra,
  },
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
    expect(Object.keys((api.schema as unknown as {shape: Record<string, unknown>}).shape).slice(0, 2)).toEqual([
      'submit',
      'child',
    ]);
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

  it('presses the submit Button on Enter in a date field, with the date typed', async () => {
    const {actions} = mount(form({component: 'DateTimeInput', label: 'Title'}), {title: ''});
    await userEvent.type(screen.getByLabelText('Title'), '12/3/2026{Enter}');
    await waitFor(() => expect(actions).toHaveLength(1));
    expect(actions[0]).toMatchObject({name: 'save', context: {title: '2026-12-03'}});
  });

  it('submits on Enter in a date field whose typed date is what the submit Button checks for', async () => {
    const components = form({component: 'DateTimeInput', label: 'Title'});
    const save = components.find(c => c.id === 'save')!;
    save['@checks'] = [{condition: {'@call': 'required', args: {value: {'@path': '/title'}}}, message: 'Pick a day'}];
    const {actions} = mount(components, {title: ''});
    await userEvent.type(screen.getByLabelText('Title'), '12/20/2026{Enter}');
    await waitFor(() => expect(actions).toHaveLength(1));
    expect(actions[0]).toMatchObject({name: 'save', context: {title: '2026-12-20'}});
  });

  it("presses the Form's own submit Button on Enter in a date field, not a host's submit button ahead of it", async () => {
    let hostPressed = 0;
    const {actions} = renderMessages(
      surface(form({component: 'DateTimeInput', label: 'Title'}, {actions: ['save']}), {title: ''}, ID),
      {
        catalog,
        wrap: surfaces => (
          <FormExtraActionsContext.Provider
            value={
              <button type="submit" onClick={() => hostPressed++}>
                Host
              </button>
            }
          >
            {surfaces}
          </FormExtraActionsContext.Provider>
        ),
      },
    );
    await userEvent.type(screen.getByLabelText('Title'), '12/3/2026{Enter}');
    await waitFor(() => expect(actions).toHaveLength(1));
    expect(hostPressed).toBe(0);
  });

  it('does not submit on Enter in a date field whose text is not a date', async () => {
    const {actions} = mount(form({component: 'DateTimeInput', label: 'Title'}), {title: ''});
    await userEvent.type(screen.getByLabelText('Title'), '12/45/2026{Enter}');
    expect(actions).toEqual([]);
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
        {
          id: 'size',
          component: 'Select',
          label: 'Size',
          value: {'@path': '/size'},
          options: [{label: 'Small', value: 'sm'}],
        },
        {id: 'save', component: 'Button', label: 'Save', action: save},
      ],
      {size: ''},
    );
    screen.getByRole('combobox', {name: 'Size'}).focus();
    await userEvent.keyboard('{Enter}');
    expect(actions).toEqual([]);
  });

  it('does not submit on Enter in an open Select', async () => {
    const {actions, processor} = mount(
      [
        {id: 'root', component: 'Form', submit: 'save', child: 'size', actions: ['save']},
        {
          id: 'size',
          component: 'Select',
          label: 'Size',
          value: {'@path': '/size'},
          options: [{label: 'Small', value: 'sm'}],
        },
        {id: 'save', component: 'Button', label: 'Save', action: save},
      ],
      {size: ''},
    );
    await userEvent.click(screen.getByRole('combobox', {name: 'Size'}));
    await screen.findByRole('option', {name: 'Small'});
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await waitFor(() => expect(processor.model.surfacesMap.get('s1')!.dataModel.get('/size')).toBe('sm'));
    expect(actions).toEqual([]);
  });

  it.each([
    ['closed', '{Enter}', ['lg']],
    ['open', '{ArrowDown}{Enter}', ['lg', 'sm']],
  ])('does not submit on Enter in a MultiSelect with its list %s', async (_, keys, expected) => {
    const {actions, processor} = mount(
      [
        {id: 'root', component: 'Form', submit: 'save', child: 'sizes', actions: ['save']},
        {
          id: 'sizes',
          component: 'MultiSelect',
          label: 'Sizes',
          value: {'@path': '/sizes'},
          options: [
            {label: 'Small', value: 'sm'},
            {label: 'Large', value: 'lg'},
          ],
        },
        {id: 'save', component: 'Button', label: 'Save', action: save},
      ],
      {sizes: ['lg']},
    );
    const box = screen.getByRole('combobox', {name: 'Sizes'});
    if (keys.startsWith('{ArrowDown}')) {
      await userEvent.click(box);
      await screen.findByRole('option', {name: 'Small'});
    } else box.focus();
    await userEvent.keyboard(keys);
    await waitFor(() => expect(processor.model.surfacesMap.get('s1')!.dataModel.get('/sizes')).toEqual(expected));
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

  it("sends nothing on Enter while the submit Button's @checks fail", async () => {
    const required = [
      {condition: {'@call': 'required', args: {value: {'@path': '/title'}}}, message: 'Give it a title.'},
    ];
    const components = form();
    const withChecks = components.map(c => (c.id === 'save' ? {...c, '@checks': required} : c));
    const {actions} = mount(withChecks, {title: ''});
    screen.getByRole('textbox', {name: 'Title'}).focus();
    await userEvent.keyboard('{Enter}');
    expect(actions).toEqual([]);
  });

  it('sends nothing on Enter while its submit Button is hidden', async () => {
    const {actions} = mount(
      form().map(c => (c.id === 'save' ? {...c, visible: false} : c)),
      {title: ''},
    );
    await userEvent.type(screen.getByRole('textbox', {name: 'Title'}), 'Lunch{Enter}');
    await new Promise(resolve => setTimeout(resolve, 20));
    expect(actions).toEqual([]);
  });

  it('works as the content of a Dialog', async () => {
    const {actions} = mount(
      [
        {
          id: 'root',
          component: 'Dialog',
          trigger: 'open',
          title: 'New item',
          child: 'form',
          open: {'@path': '/ui/new'},
        },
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

describe('Form with an input in a built-in error', () => {
  // A probe input whose built-in error is bound to the data model, so a test can set and clear it.
  const PROBE_ID = 'https://example.test/chakra/form-errors/v1';
  const probeCatalog = createChakraCatalog(defineChakraCatalog({id: PROBE_ID, extensions: [probeExtension]}), [
    probeImplementations,
  ]);
  const show = (components: A2uiComponent[], model: Record<string, unknown>) =>
    renderMessages(surface(components, model, PROBE_ID), {catalog: probeCatalog});
  type Processor = ReturnType<typeof show>['processor'];
  const set = (processor: Processor, path: string, value: unknown) =>
    act(async () => {
      processor.model.surfacesMap.get('s1')!.dataModel.set(path, value);
    });
  const send = {event: {name: 'save'}};

  /** A Form holding a phone and an email probe, each with a built-in error bound to /errors, and a Save Button. */
  const probes = (extra: Record<string, unknown> = {}): A2uiComponent[] => [
    {id: 'root', component: 'Form', submit: 'save', child: 'body', actions: ['save']},
    {id: 'body', component: 'Column', children: ['phone', 'email']},
    {
      id: 'phone',
      component: 'Probe',
      label: 'Phone',
      value: {'@path': '/phone'},
      problem: {'@path': '/errors/phone'},
      ...extra,
    },
    {id: 'email', component: 'Probe', label: 'Email', value: {'@path': '/email'}, problem: {'@path': '/errors/email'}},
    {id: 'save', component: 'Button', label: 'Save', variant: 'solid', action: send},
  ];
  const model = (phone: string, email: string) => ({
    phone: '555',
    email: 'a@',
    errors: {phone, email},
    ui: {phone: true},
  });

  it('sends nothing when the submit Button is pressed, focusing the input and showing its message though it was never left', async () => {
    const {actions} = show(probes(), model('Must have its area code', ''));
    expect(screen.queryByText('Must have its area code')).toBeNull();
    await userEvent.click(screen.getByRole('button', {name: 'Save'}));
    expect(screen.getByText('Must have its area code')).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByLabelText('Phone'));
    expect(screen.getByLabelText('Phone').getAttribute('aria-invalid')).toBe('true');
    await new Promise(resolve => setTimeout(resolve, 20));
    expect(actions).toEqual([]);
  });

  it('sends nothing on Enter in a one-line field, focusing the input in error', async () => {
    const {actions} = show(probes(), model('', 'Must be a valid email address'));
    screen.getByLabelText('Phone').focus();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByText('Must be a valid email address')).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByLabelText('Email'));
    await new Promise(resolve => setTimeout(resolve, 20));
    expect(actions).toEqual([]);
  });

  it('sends once the error clears', async () => {
    const {actions, processor} = show(probes(), model('Must have its area code', ''));
    await userEvent.click(screen.getByRole('button', {name: 'Save'}));
    expect(actions).toEqual([]);
    await set(processor, '/errors/phone', '');
    await userEvent.click(screen.getByRole('button', {name: 'Save'}));
    await waitFor(() => expect(actions).toHaveLength(1));
    expect(actions[0]).toMatchObject({name: 'save'});
  });

  it('is not held by an input in error once that input is hidden', async () => {
    const {actions, processor} = show(probes({visible: {'@path': '/ui/phone'}}), model('Must have its area code', ''));
    await set(processor, '/ui/phone', false);
    expect(screen.queryByLabelText('Phone')).toBeNull();
    await userEvent.click(screen.getByRole('button', {name: 'Save'}));
    await waitFor(() => expect(actions).toHaveLength(1));
  });

  it('focuses the first input in error in document order', async () => {
    const {actions} = show(probes(), model('Must have its area code', 'Must be a valid email address'));
    screen.getByLabelText('Email').focus();
    await userEvent.keyboard('{Enter}');
    expect(document.activeElement).toBe(screen.getByLabelText('Phone'));
    expect(screen.getByText('Must have its area code')).toBeTruthy();
    expect(screen.getByText('Must be a valid email address')).toBeTruthy();
    expect(actions).toEqual([]);
  });

  it('is held by a parse error too', async () => {
    const components = probes().map(c =>
      c.id === 'phone' ? {...c, problem: undefined, unparsed: 'Must be an amount'} : c,
    );
    const {actions} = show(components, model('', ''));
    await userEvent.click(screen.getByRole('button', {name: 'Save'}));
    expect(screen.getByText('Must be an amount')).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByLabelText('Phone'));
    expect(actions).toEqual([]);
  });
});

describe('Form with a disabled input in error', () => {
  const telForm = (): A2uiComponent[] => [
    {id: 'root', component: 'Form', submit: 'save', child: 'phone', actions: ['save']},
    {
      id: 'phone',
      component: 'TextField',
      type: 'tel',
      label: 'Phone',
      value: {'@path': '/phone'},
      disabled: {'@path': '/off'},
    },
    {id: 'save', component: 'Button', label: 'Save', action: {event: {name: 'save'}}},
  ];

  it('is not held by a disabled input, and is held again once it is enabled', async () => {
    const {actions, processor} = mount(telForm(), {phone: 'call me', off: true});
    await userEvent.click(screen.getByRole('button', {name: 'Save'}));
    await waitFor(() => expect(actions).toHaveLength(1));
    await act(async () => {
      processor.model.surfacesMap.get('s1')!.dataModel.set('/off', false);
    });
    await userEvent.click(screen.getByRole('button', {name: 'Save'}));
    await new Promise(resolve => setTimeout(resolve, 20));
    expect(actions).toHaveLength(1);
    expect(document.activeElement).toBe(screen.getByRole('textbox', {name: 'Phone'}));
  });
});

describe('Form with an input in error in a hidden panel', () => {
  const phone = {id: 'phone', component: 'TextField', type: 'tel', label: 'Phone', value: {'@path': '/phone'}};
  const name = {id: 'name', component: 'TextField', label: 'Name', value: {'@path': '/name'}};
  const save = {id: 'save', component: 'Button', label: 'Save', action: {event: {name: 'save'}}};
  const formOf = (child: string, ...rest: Record<string, unknown>[]): A2uiComponent[] => [
    {id: 'root', component: 'Form', submit: 'save', child, actions: ['save']},
    ...(rest as A2uiComponent[]),
    save,
  ];
  const tabs = {
    id: 'tabs',
    component: 'Tabs',
    items: [
      {title: 'Billing', child: 'name'},
      {title: 'Contact', child: 'phone'},
    ],
  };
  const press = async () => {
    await userEvent.click(screen.getByRole('button', {name: 'Save'}));
    await new Promise(resolve => setTimeout(resolve, 20));
  };

  it('selects the tab the input is on, then shows its message and focuses it', async () => {
    const {actions} = mount(formOf('tabs', tabs, name, phone), {phone: 'call me', name: 'Ada'});
    expect(screen.getByRole('tab', {name: 'Billing'}).getAttribute('aria-selected')).toBe('true');
    await press();
    expect(actions).toEqual([]);
    expect(screen.getByRole('tab', {name: 'Contact'}).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tabpanel', {name: 'Contact'}).hidden).toBe(false);
    expect(screen.getByText('Must have its area code, or + and its country code')).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('textbox', {name: 'Phone'}));
  });

  it('still lets the user choose tabs after a reveal', async () => {
    mount(formOf('tabs', tabs, name, phone), {phone: 'call me', name: 'Ada'});
    await press();
    await userEvent.click(screen.getByRole('tab', {name: 'Billing'}));
    expect(screen.getByRole('tab', {name: 'Billing'}).getAttribute('aria-selected')).toBe('true');
  });

  it('opens the collapsed Accordion section the input is in, then focuses it', async () => {
    const accordion = {
      id: 'sections',
      component: 'Accordion',
      items: [
        {title: 'Billing', child: 'name'},
        {title: 'Contact', child: 'phone'},
      ],
    };
    const {actions} = mount(formOf('sections', accordion, name, phone), {phone: 'call me', name: 'Ada'});
    const contact = screen.getByRole('button', {name: 'Contact'});
    expect(contact.getAttribute('aria-expanded')).toBe('false');
    await press();
    expect(actions).toEqual([]);
    expect(contact.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('Must have its area code, or + and its country code')).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('textbox', {name: 'Phone'}));
  });

  it('opens every panel around the input: a tab inside an Accordion section', async () => {
    const accordion = {id: 'sections', component: 'Accordion', items: [{title: 'Details', child: 'tabs'}]};
    const {actions} = mount(formOf('sections', accordion, tabs, name, phone), {phone: 'call me', name: 'Ada'});
    await press();
    expect(actions).toEqual([]);
    expect(screen.getByRole('button', {name: 'Details'}).getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('tab', {name: 'Contact'}).getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(screen.getByRole('textbox', {name: 'Phone'}));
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

  it("accepts a submit Button anywhere under the Form's child", () => {
    const nested: A2uiComponent[] = [
      {id: 'root', component: 'Form', submit: 'save', child: 'body'},
      {id: 'body', component: 'Column', children: ['field', 'row']},
      {id: 'field', component: 'TextField', label: 'Title', value: {'@path': '/title'}},
      {id: 'row', component: 'Row', children: ['save']},
      {id: 'save', component: 'Button', label: 'Save', action: save},
    ];
    expect(check(nested)).toEqual([]);
  });

  it("reports a submit Button outside the Form, such as in its Dialog's actions, where Enter cannot reach it", () => {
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

// A dialog has one footer, on the right: the host's Cancel, then the Form's own actions. A host that shows a Form in its
// own dialog passes its buttons in through FormExtraActionsContext instead of drawing a second footer.
describe('Form actions row', () => {
  /** The action row: the nearest wrapping flex line around Save. */
  const row = (): HTMLElement => {
    let el = screen.getByRole('button', {name: 'Save'}).parentElement;
    while (el && getComputedStyle(el).flexWrap !== 'wrap') el = el.parentElement;
    if (!el) throw new Error('no action row');
    return el;
  };
  const names = (el: HTMLElement) => [...el.querySelectorAll('button')].map(b => b.textContent);

  it('sits on the right, in the order given', () => {
    mount(form());
    expect(getComputedStyle(row()).justifyContent).toBe('flex-end');
    expect(names(row())).toEqual(['Cancel', 'Save']);
  });

  it("draws the host's buttons first, in the same row", () => {
    renderMessages(surface(form({}, {actions: ['save']}), {}, ID), {
      catalog,
      wrap: surfaces => (
        <FormExtraActionsContext.Provider value={<button type="button">Close</button>}>
          {surfaces}
        </FormExtraActionsContext.Provider>
      ),
    });
    expect(names(row())).toEqual(['Close', 'Save']);
  });

  it("does not submit when the host's button is pressed", async () => {
    const {actions} = renderMessages(surface(form({}, {actions: ['save']}), {title: 'x'}, ID), {
      catalog,
      wrap: surfaces => (
        <FormExtraActionsContext.Provider value={<button type="button">Close</button>}>
          {surfaces}
        </FormExtraActionsContext.Provider>
      ),
    });
    await userEvent.click(screen.getByRole('button', {name: 'Close'}));
    expect(actions).toEqual([]);
  });

  it('draws only its own actions outside any host', () => {
    mount(form({}, {actions: ['save']}));
    expect(names(row())).toEqual(['Save']);
  });
});
