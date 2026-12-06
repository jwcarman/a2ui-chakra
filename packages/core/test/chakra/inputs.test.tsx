import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {act, cleanup, screen, waitFor, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {FAMILIES, defineChakraCatalog} from '../../src/catalog/index';
import {isInputApi} from '../../src/catalog/chakra/rules';
import type {A2uiComponent} from '../../src/catalog/index';
import {createChakraCatalog} from '../../src/create-catalog';
import {FAMILY_UI} from '../../src/chakra/index';
import './resize-observer';
import {checkRules, renderMessages, surface} from '../../src/testing';
import {hostIn, hosting} from './form-host';

afterEach(cleanup);

const ID = 'https://example.test/chakra/inputs/v1';
const def = defineChakraCatalog({id: ID});
const catalog = createChakraCatalog(def);
const mount = (components: A2uiComponent[], model: Record<string, unknown> = {}) =>
  renderMessages(surface(components, model, ID), {catalog});

type Processor = ReturnType<typeof renderMessages>['processor'];

/** The value of `path` in surface s1's data model. */
function modelValue(processor: Processor, path: string): unknown {
  const s = processor.model.surfacesMap.get('s1');
  if (!s) throw new Error('surface s1 missing');
  return s.dataModel.get(path);
}

/** Records the bound value at `path` at the moment each action leaves the surface. */
function valuesWhenSent(processor: Processor, path: string): unknown[] {
  const seen: unknown[] = [];
  const s = processor.model.surfacesMap.get('s1');
  if (!s) throw new Error('surface s1 missing');
  s.onAction.subscribe(() => {
    seen.push(s.dataModel.get(path));
  });
  return seen;
}

const required = (path: string, message: string) => [
  {condition: {'@call': 'required', args: {value: {'@path': path}}}, message},
];
const PHONE = 'Must have its area code, or + and its country code';
const changed = {event: {name: 'changed', context: {v: {'@path': '/v'}}}};
/** Searches a Select or MultiSelect labelled L and picks Large, waiting for the list unless the box is disabled. */
async function pickLarge() {
  const box = screen.getByRole<HTMLInputElement>('combobox', {name: 'L'});
  await userEvent.type(box, 'Lar');
  if (!box.disabled) await screen.findByRole('option', {name: 'Large'});
  await userEvent.keyboard('{ArrowDown}{Enter}');
}
const OPTIONS = [
  {label: 'Small', value: 'sm'},
  {label: 'Large', value: 'lg'},
];

describe('inputs family', () => {
  it('registers every input component with an implementation', () => {
    const names = [
      'TextField',
      'NumberInput',
      'MoneyInput',
      'Slider',
      'DateTimeInput',
      'Checkbox',
      'Switch',
      'PinInput',
      'Rating',
      'TagsInput',
      'RadioGroup',
      'Select',
      'SegmentedControl',
      'CheckboxGroup',
      'MultiSelect',
      'Fieldset',
      'Form',
      'Button',
      'Menu',
    ];
    expect(FAMILIES.inputs.apis.map(a => a.name)).toEqual(names);
    expect(FAMILY_UI.inputs.map(i => i.name)).toEqual(names);
    expect(FAMILIES.inputs.instructions).not.toBe('');
  });

  it('passes the rules check, and every input is built with defineInput', () => {
    expect(checkRules(FAMILIES.inputs.apis)).toEqual([]);
    const plain = new Set(['Fieldset', 'Form', 'Button', 'Menu']);
    for (const api of FAMILIES.inputs.apis) expect(isInputApi(api), api.name).toBe(!plain.has(api.name));
  });
});

// One row per input: how to drive it once, and what the bound value then is. Every input writes, then fires its action
// with the new value in the context, and shows the first failing check in place of its description.
const driven: {
  name: string;
  props: Record<string, unknown>;
  model: unknown;
  drive: () => Promise<void>;
  expected: unknown;
}[] = [
  {
    name: 'TextField',
    props: {},
    model: '',
    drive: async () => {
      await userEvent.type(screen.getByLabelText('L'), 'a');
    },
    expected: 'a',
  },
  {
    name: 'NumberInput',
    props: {},
    model: 0,
    drive: async () => {
      await userEvent.type(screen.getByLabelText('L'), '7');
    },
    expected: 7,
  },
  {
    name: 'MoneyInput',
    props: {},
    model: null,
    drive: async () => {
      await userEvent.type(screen.getByLabelText('L'), '7');
    },
    expected: {minorUnits: 700, currency: 'USD'},
  },
  {
    name: 'Slider',
    props: {min: 0, max: 100},
    model: 0,
    drive: async () => {
      screen.getByRole('slider', {hidden: true}).focus();
      await userEvent.keyboard('{ArrowRight}');
    },
    expected: 1,
  },
  {
    name: 'DateTimeInput',
    props: {},
    model: '',
    drive: async () => {
      await userEvent.type(screen.getByLabelText('L'), '12/3/2026');
      await userEvent.tab();
    },
    expected: '2026-12-03',
  },
  {
    name: 'Checkbox',
    props: {},
    model: false,
    drive: async () => {
      await userEvent.click(screen.getByLabelText('L'));
    },
    expected: true,
  },
  {
    name: 'Switch',
    props: {},
    model: false,
    drive: async () => {
      await userEvent.click(screen.getByLabelText('L'));
    },
    expected: true,
  },
  {
    name: 'PinInput',
    props: {length: 4},
    model: '',
    drive: async () => {
      await userEvent.click(
        document.querySelector<HTMLInputElement>('[data-scope="pin-input"][data-part="input"]') as HTMLElement,
      );
      await userEvent.keyboard('12');
    },
    expected: '12',
  },
  {
    name: 'Rating',
    props: {},
    model: 0,
    drive: async () => {
      await userEvent.click(screen.getByRole('radio', {name: '4 stars'}));
    },
    expected: 4,
  },
  {
    name: 'TagsInput',
    props: {},
    model: [],
    drive: async () => {
      await userEvent.type(screen.getByLabelText('L'), 'urgent{Enter}');
    },
    expected: ['urgent'],
  },
  {
    name: 'RadioGroup',
    props: {options: OPTIONS},
    model: '',
    drive: async () => {
      await userEvent.click(screen.getByRole('radio', {name: 'Large'}));
    },
    expected: 'lg',
  },
  {
    name: 'Select',
    props: {options: OPTIONS},
    model: '',
    drive: pickLarge,
    expected: 'lg',
  },
  {
    name: 'MultiSelect',
    props: {options: OPTIONS},
    model: ['sm'],
    drive: pickLarge,
    expected: ['sm', 'lg'],
  },
  {
    name: 'SegmentedControl',
    props: {options: OPTIONS},
    model: 'sm',
    drive: async () => {
      await userEvent.click(screen.getByLabelText('Large'));
    },
    expected: 'lg',
  },
  {
    name: 'CheckboxGroup',
    props: {options: OPTIONS},
    model: [],
    drive: async () => {
      await userEvent.click(screen.getByRole('checkbox', {name: 'Large'}));
    },
    expected: ['lg'],
  },
];

describe.each(driven)('$name', ({name, props, model, drive, expected}) => {
  const comp = (extra: Record<string, unknown> = {}): A2uiComponent[] => [
    {id: 'root', component: name, label: 'L', value: {'@path': '/v'}, ...props, ...extra},
  ];

  it('writes the bound value, then sends its action with the new value', async () => {
    const {processor, actions} = mount(comp({action: changed}), {v: model});
    const seen = valuesWhenSent(processor, '/v');
    await drive();
    await waitFor(() => expect(modelValue(processor, '/v')).toEqual(expected));
    expect(actions.length).toBeGreaterThan(0);
    expect(seen.at(-1)).toEqual(expected);
    expect(actions.at(-1)).toMatchObject({name: 'changed', context: {v: expected}});
  });

  it('shows a failing check instead of the description, and the description otherwise', () => {
    mount(comp({description: 'Helper text', '@checks': required('/v', 'Fill this in.')}), {
      v: Array.isArray(model) ? [] : '',
    });
    expect(screen.getByText('Fill this in.')).toBeTruthy();
    expect(screen.queryByText('Helper text')).toBeNull();
    cleanup();
    mount(comp({description: 'Helper text', '@checks': required('/v', 'Fill this in.')}), {
      v: Array.isArray(model) ? ['x'] : model === 0 || model === false ? 'x' : 'x',
    });
    expect(screen.getByText('Helper text')).toBeTruthy();
  });

  it("shows the form host's error for its bound path over a failing check, and clears it when edited", async () => {
    const h = hosting({}, {'/v': 'Taken already.'});
    renderMessages(
      surface(comp({description: 'Helper text', '@checks': required('/v', 'Fill this in.')}), {v: model}, ID),
      {catalog, wrap: hostIn(h)},
    );
    expect(screen.getByText('Taken already.')).toBeTruthy();
    expect(screen.queryByText('Fill this in.')).toBeNull();
    expect(screen.queryByText('Helper text')).toBeNull();
    expect(h.asked).toContain('/v');
    await drive();
    await waitFor(() => expect(screen.queryByText('Taken already.')).toBeNull());
    expect(h.cleared).toContain('/v');
  });

  it("is marked required when the form host's rules require it", () => {
    renderMessages(surface(comp(), {v: model}, ID), {catalog, wrap: hostIn(hosting({'/v': {required: true}}))});
    // ARIA has no aria-required for a slider or a group (of checkboxes, of PIN boxes): their label's indicator says it.
    if (name === 'Slider' || name === 'CheckboxGroup' || name === 'PinInput')
      expect(document.querySelector('.chakra-field__requiredIndicator')).not.toBeNull();
    else expect(document.querySelector('[aria-required="true"]')).not.toBeNull();
  });

  it('does not write when disabled', async () => {
    const {processor, actions} = mount(comp({disabled: true, action: changed}), {v: model});
    // The control must really be disabled, not merely unreachable: find what the family renders for it.
    const controls = [
      ...document.querySelectorAll<HTMLElement>(
        'input:not([hidden]), textarea, select, button, [role="slider"], [data-scope="rating-group"][data-part="item"]',
      ),
    ];
    expect(controls.length).toBeGreaterThan(0);
    expect(
      controls.every(
        el =>
          el.matches(':disabled') || el.getAttribute('aria-disabled') === 'true' || el.hasAttribute('data-disabled'),
      ),
    ).toBe(true);
    await drive();
    expect(modelValue(processor, '/v')).toEqual(model);
    expect(actions).toHaveLength(0);
  });
});

describe('label above, description below', () => {
  it.each(['TextField', 'NumberInput', 'DateTimeInput', 'Select'])(
    '%s shows the label and the description',
    component => {
      mount(
        [
          {
            id: 'root',
            component,
            label: 'Name',
            description: 'As on your ID.',
            value: {'@path': '/v'},
            ...(component === 'Select' ? {options: OPTIONS} : {}),
          },
        ],
        {v: ''},
      );
      expect(screen.getByText('Name')).toBeTruthy();
      expect(screen.getByText('As on your ID.')).toBeTruthy();
    },
  );
});

describe('TextField', () => {
  it('masks a password, renders multiline as a textarea and an email as type email', () => {
    mount([{id: 'root', component: 'TextField', label: 'Secret', type: 'password', value: {'@path': '/v'}}], {v: ''});
    expect(screen.getByLabelText('Secret').getAttribute('type')).toBe('password');
    cleanup();
    mount([{id: 'root', component: 'TextField', label: 'Notes', type: 'multiline', value: {'@path': '/v'}}], {v: ''});
    expect(screen.getByLabelText('Notes').tagName).toBe('TEXTAREA');
    cleanup();
    mount(
      [
        {
          id: 'root',
          component: 'TextField',
          label: 'Email',
          type: 'email',
          placeholder: 'you@example.com',
          value: {'@path': '/v'},
        },
      ],
      {v: ''},
    );
    const input = screen.getByLabelText('Email');
    expect(input.getAttribute('type')).toBe('email');
    expect(input.getAttribute('placeholder')).toBe('you@example.com');
  });

  it('shows plain text by default', () => {
    mount([{id: 'root', component: 'TextField', label: 'Name', value: {'@path': '/v'}}], {v: 'Ada'});
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Ada');
    expect(screen.getByLabelText('Name').getAttribute('type')).toBe('text');
  });

  it('puts @accessibility on the input itself: its label names it and its description is announced', async () => {
    mount([
      {
        id: 'root',
        component: 'TextField',
        label: 'Name',
        value: '',
        '@accessibility': {label: 'Full name', description: 'As on your passport'},
      },
    ]);
    const input = await screen.findByRole('textbox', {name: 'Full name'});
    expect(input.getAttribute('aria-description')).toContain('As on your passport');
  });
});

describe('TextField tel, email and url', () => {
  const contact = (type: string, model: unknown = '', theme: Record<string, unknown> = {}) =>
    renderMessages(
      surface([{id: 'root', component: 'TextField', label: 'Contact', type, value: {'@path': '/v'}}], {v: model}, ID),
      {catalog, theme},
    );
  const field = () => screen.getByLabelText('Contact') as HTMLInputElement;
  const leave = async () => {
    await userEvent.tab();
  };

  it('uses the native tel, email and url input types', () => {
    for (const type of ['tel', 'email', 'url']) {
      contact(type);
      expect(field().getAttribute('type')).toBe(type);
      cleanup();
    }
  });

  it('tel writes E.164 once the number is valid while showing what was typed, and its display form after blur', async () => {
    const {processor} = contact('tel');
    await userEvent.type(field(), '614-555-014');
    expect(modelValue(processor, '/v')).toBe('614-555-014');
    await userEvent.type(field(), '2');
    expect(modelValue(processor, '/v')).toBe('+16145550142');
    expect(field().value).toBe('614-555-0142');
    await leave();
    expect(field().value).toBe('(614) 555-0142');
    expect(modelValue(processor, '/v')).toBe('+16145550142');
    expect(screen.queryByText(PHONE)).toBeNull();
  });

  it('tel writes text that is not a number as typed, and shows the phone message once left', async () => {
    const {processor} = contact('tel');
    await userEvent.type(field(), 'call me');
    expect(modelValue(processor, '/v')).toBe('call me');
    expect(screen.queryByText(PHONE)).toBeNull();
    await leave();
    expect(screen.getByText(PHONE)).toBeDefined();
    expect(field().value).toBe('call me');
  });

  it('tel follows the provider: northAmerican false wants a country code, and its message replaces the phone message', async () => {
    contact('tel', '', {phone: {northAmerican: false, message: 'Include the country code'}});
    await userEvent.type(field(), '6145550142');
    await leave();
    expect(screen.getByText('Include the country code')).toBeDefined();
    expect(screen.queryByText(PHONE)).toBeNull();
  });

  it('shows a bound value as it is and leaves the model alone until the user types', async () => {
    const {processor} = contact('tel', '614-555-0142');
    expect(field().value).toBe('614-555-0142');
    expect(modelValue(processor, '/v')).toBe('614-555-0142');
    await userEvent.type(field(), ' ');
    expect(modelValue(processor, '/v')).toBe('+16145550142');
  });

  it('takes a new value from the data model', async () => {
    const {processor} = contact('tel');
    await userEvent.type(field(), '614');
    act(() => {
      processor.processMessages([
        {version: '1.0', updateDataModel: {surfaceId: 's1', path: '/v', value: '+442071234567'}},
      ]);
    });
    await waitFor(() => expect(field().value).toBe('+442071234567'));
  });

  it.each([
    ['tel', '614-555-0142', '+442071234567', '+16145550142'],
    ['text', 'abc', 'other', 'abc'],
  ])(
    "a %s field takes the data model's values in turn, even one equal to what it wrote before",
    async (type, typed, b, a) => {
      const {processor} = contact(type);
      await userEvent.type(field(), typed);
      const set = (value: string) =>
        act(() => {
          processor.processMessages([{version: '1.0', updateDataModel: {surfaceId: 's1', path: '/v', value}}]);
        });
      set(b);
      await waitFor(() => expect(field().value).toBe(b));
      set(a);
      await waitFor(() => expect(field().value).toBe(a));
    },
  );

  it('tel with northAmerican false keeps a valid +1 number valid after blur', async () => {
    const {processor} = contact('tel', '', {phone: {northAmerican: false}});
    await userEvent.type(field(), '+16145550142');
    await leave();
    expect(screen.queryByText(PHONE)).toBeNull();
    expect(modelValue(processor, '/v')).toBe('+16145550142');
  });

  it('email writes the trimmed address once valid, and shows the email message for an address that is not', async () => {
    const {processor} = contact('email');
    await userEvent.type(field(), ' ann@example.com ');
    expect(modelValue(processor, '/v')).toBe('ann@example.com');
    await userEvent.clear(field());
    await userEvent.type(field(), 'ann@');
    expect(modelValue(processor, '/v')).toBe('ann@');
    await leave();
    expect(screen.getByText('Must be a valid email address')).toBeDefined();
  });

  it("email takes the provider's message", async () => {
    contact('email', '', {messages: {email: 'Check the address'}});
    await userEvent.type(field(), 'ann@');
    await leave();
    expect(screen.getByText('Check the address')).toBeDefined();
  });

  it("url refuses an address without http or https, and takes the provider's message", async () => {
    const {processor} = contact('url');
    await userEvent.type(field(), 'example.com');
    await leave();
    expect(screen.getByText('Must be a web address starting with https://')).toBeDefined();
    await userEvent.clear(field());
    await userEvent.type(field(), 'https://example.com ');
    expect(modelValue(processor, '/v')).toBe('https://example.com');
    expect(screen.queryByText('Must be a web address starting with https://')).toBeNull();
    cleanup();
    contact('url', '', {messages: {url: 'Start it with https://'}});
    await userEvent.type(field(), 'example.com');
    await leave();
    expect(screen.getByText('Start it with https://')).toBeDefined();
  });

  it('shows no built-in message for an empty field', async () => {
    for (const type of ['tel', 'email', 'url']) {
      contact(type);
      await userEvent.type(field(), 'x');
      await userEvent.clear(field());
      await leave();
      expect(screen.queryByText(/Must /)).toBeNull();
      cleanup();
    }
  });

  describe('in a Form', () => {
    const inForm = (model: string) =>
      mount(
        [
          {id: 'root', component: 'Form', submit: 'save', child: 'phone', actions: ['save']},
          {id: 'phone', component: 'TextField', label: 'Contact', type: 'tel', value: {'@path': '/v'}},
          {
            id: 'save',
            component: 'Button',
            label: 'Save',
            action: {event: {name: 'save', context: {v: {'@path': '/v'}}}},
          },
        ],
        {v: model},
      );

    it('sends nothing on Enter while the number is not valid', async () => {
      const {actions} = inForm('');
      await userEvent.type(field(), 'call me{Enter}');
      await act(async () => {});
      expect(actions).toHaveLength(0);
      expect(screen.getByText(PHONE)).toBeDefined();
    });

    it('sends a +1 number on Enter after blur when the provider wants a country code', async () => {
      const {actions} = renderMessages(
        surface(
          [
            {id: 'root', component: 'Form', submit: 'save', child: 'phone', actions: ['save']},
            {id: 'phone', component: 'TextField', label: 'Contact', type: 'tel', value: {'@path': '/v'}},
            {
              id: 'save',
              component: 'Button',
              label: 'Save',
              action: {event: {name: 'save', context: {v: {'@path': '/v'}}}},
            },
          ],
          {v: ''},
          ID,
        ),
        {catalog, theme: {phone: {northAmerican: false}}},
      );
      await userEvent.type(field(), '+16145550142');
      await leave();
      await userEvent.type(field(), '{Enter}');
      await waitFor(() => expect(actions).toHaveLength(1));
      expect(actions[0]).toMatchObject({name: 'save', context: {v: '+16145550142'}});
    });

    it('sends the E.164 number on Enter', async () => {
      const {actions} = inForm('');
      await userEvent.type(field(), '(614) 555-0142{Enter}');
      await waitFor(() => expect(actions).toHaveLength(1));
      expect(actions[0]).toMatchObject({name: 'save', context: {v: '+16145550142'}});
    });
  });
});

describe('NumberInput', () => {
  // Chakra copies the typed text back into the input one animation frame after each change. userEvent types faster
  // than that, so a late copy of "2" can land on top of "2." and the field reads "2" for a moment. Running the frame
  // callback at once takes the timing out; what is under test is the component's own text handling.
  beforeEach(() => {
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      callback(0);
      return 0;
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  const field = () => screen.getByLabelText('Quantity') as HTMLInputElement;
  const mountNumber = (value: unknown, extra: Record<string, unknown> = {}) =>
    mount([{id: 'root', component: 'NumberInput', label: 'Quantity', value: {'@path': '/n'}, ...extra}], {n: value});

  it('writes numbers, null when emptied, and nothing for a partial entry', async () => {
    const {processor, actions} = mountNumber(3, {action: {event: {name: 'changed'}}});
    await userEvent.clear(field());
    expect(modelValue(processor, '/n') ?? null).toBeNull();
    await userEvent.type(field(), '42');
    expect(modelValue(processor, '/n')).toBe(42);
    expect(typeof modelValue(processor, '/n')).toBe('number');
    // "-" is not a number yet: the model keeps its last value and no action is sent.
    await userEvent.clear(field());
    await act(async () => {}); // actions leave the surface asynchronously
    const sent = actions.length;
    await userEvent.type(field(), '-');
    expect(modelValue(processor, '/n') ?? null).toBeNull();
    await act(async () => {});
    expect(actions).toHaveLength(sent);
    await userEvent.type(field(), '3');
    expect(modelValue(processor, '/n')).toBe(-3);
    // "1." keeps 1 as the value; the dot alone writes nothing new.
    await userEvent.clear(field());
    await userEvent.type(field(), '1');
    expect(modelValue(processor, '/n')).toBe(1);
    await act(async () => {});
    const afterOne = actions.length;
    await userEvent.type(field(), '.');
    expect(modelValue(processor, '/n')).toBe(1);
    await act(async () => {});
    expect(actions).toHaveLength(afterOne);
    await userEvent.type(field(), '5');
    expect(modelValue(processor, '/n')).toBe(1.5);
  });

  it('keeps a partial entry on screen and takes a new value from the data model', async () => {
    const {processor} = mountNumber(1);
    await userEvent.clear(field());
    await userEvent.type(field(), '2.');
    expect(field().value).toBe('2.');
    act(() => {
      processor.processMessages([{version: '1.0', updateDataModel: {surfaceId: 's1', path: '/n', value: 9}}]);
    });
    await waitFor(() => expect(field().value).toBe('9'));
  });

  it.each([
    ['integer', 3.7, '4'],
    ['decimal', 1.256, '1.26'],
    ['percent', 0.255, '25.5%'],
    ['compact', 1234, '1234'],
    [undefined, 1234.5, '1234.5'],
  ])('shows a %s value in its format', (format, value, shown) => {
    mountNumber(value, format === undefined ? {} : {format});
    expect(field().value).toBe(shown);
  });

  it('steps with the buttons by `step`, within min and max', async () => {
    const {processor} = mountNumber(2, {min: 0, max: 3, step: 1});
    await userEvent.click(screen.getByRole('button', {name: /increment/i}));
    expect(modelValue(processor, '/n')).toBe(3);
    await userEvent.click(screen.getByRole('button', {name: /increment/i}));
    expect(modelValue(processor, '/n')).toBe(3);
  });

  it('percent reads a fraction: 0.25 shows 25% and typing 25 writes 0.25', async () => {
    const {processor} = mountNumber(0.25, {format: 'percent'});
    expect(field().value).toBe('25%');
    await userEvent.clear(field());
    await userEvent.type(field(), '40');
    expect(modelValue(processor, '/n')).toBe(0.4);
    expect(field().value).toBe('40');
    act(() => {
      processor.processMessages([{version: '1.0', updateDataModel: {surfaceId: 's1', path: '/n', value: 0.5}}]);
    });
    await waitFor(() => expect(field().value).toBe('50%'));
  });

  it('compact is edited in full: 1200 stays 1200 and typing 3500 writes 3500', async () => {
    const {processor} = mountNumber(1200, {format: 'compact'});
    expect(field().value).toBe('1200');
    await userEvent.clear(field());
    await userEvent.type(field(), '3500');
    expect(modelValue(processor, '/n')).toBe(3500);
    expect(field().value).toBe('3500');
  });

  it('shows a number in the requested format', () => {
    mountNumber(1234, {format: 'integer'});
    expect(field().value).toBe('1,234');
    cleanup();
    mountNumber(1234, {format: 'currency'});
    expect(field().value).toBe('$1,234');
    cleanup();
    mountNumber(1234.5, {format: 'currency'});
    expect(field().value).toBe('$1,234.50');
  });
});

describe('Slider in a disabled Fieldset', () => {
  it('is read-only: the thumb is disabled and the keyboard does not move it', async () => {
    const {processor, actions} = mount(
      [
        {id: 'root', component: 'Fieldset', title: 'Audio', disabled: true, children: ['vol']},
        {id: 'vol', component: 'Slider', label: 'Volume', max: 100, value: {'@path': '/v'}, action: changed},
      ],
      {v: 10},
    );
    const thumb = screen.getByRole('slider', {hidden: true});
    expect(
      thumb.matches(':disabled') ||
        thumb.getAttribute('aria-disabled') === 'true' ||
        thumb.hasAttribute('data-disabled'),
    ).toBe(true);
    thumb.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(modelValue(processor, '/v')).toBe(10);
    expect(actions).toHaveLength(0);
  });
});

describe('Slider', () => {
  it.each([false, true])('names its thumb with its label (showValue %s)', showValue => {
    mount([{id: 'root', component: 'Slider', label: 'Volume', min: 0, max: 10, showValue, value: {'@path': '/v'}}], {
      v: 4,
    });
    expect(screen.getByRole('slider', {hidden: true}).getAttribute('aria-label')).toBe('Volume');
  });

  it('shows its value when showValue is set', () => {
    mount(
      [{id: 'root', component: 'Slider', label: 'Volume', min: 0, max: 10, showValue: true, value: {'@path': '/v'}}],
      {v: 4},
    );
    expect(screen.getByText('4')).toBeTruthy();
  });

  it('moves by step', async () => {
    const {processor} = mount(
      [{id: 'root', component: 'Slider', label: 'Volume', min: 0, max: 100, step: 10, value: {'@path': '/v'}}],
      {v: 0},
    );
    screen.getByRole('slider', {hidden: true}).focus();
    for (let i = 0; i < 4; i++) await userEvent.keyboard('{ArrowRight}');
    expect(modelValue(processor, '/v')).toBe(40);
  });
});

describe('DateTimeInput', () => {
  const when = (props: Record<string, unknown> = {}): A2uiComponent[] => [
    {id: 'root', component: 'DateTimeInput', label: 'When', value: {'@path': '/v'}, ...props},
  ];
  const mountDate = (props: Record<string, unknown>, model: Record<string, unknown>, locale = 'en-US') =>
    renderMessages(surface(when(props), model, ID), {catalog, theme: {locale}});
  const box = () => screen.getByLabelText('When') as HTMLInputElement;
  const part = (name: string) => document.querySelector<HTMLElement>(`[data-scope="date-picker"][data-part="${name}"]`);
  const dayCell = (day: number) =>
    [...document.querySelectorAll<HTMLElement>('[data-scope="date-picker"][data-part="table-cell-trigger"]')].find(
      c => c.textContent === String(day) && !c.hasAttribute('data-outside-range'),
    );

  it('draws a date with the DatePicker, a time and a date and time natively', () => {
    mountDate({}, {v: ''});
    expect(part('root')).not.toBeNull();
    cleanup();
    mountDate({type: 'time'}, {v: ''});
    expect(box().type).toBe('time');
    cleanup();
    mountDate({type: 'datetime'}, {v: ''});
    expect(box().type).toBe('datetime-local');
  });

  it("shows a bound date in the locale's format", () => {
    mountDate({}, {v: '2026-12-03'});
    expect(box().value).toBe('12/03/2026');
    cleanup();
    mountDate({}, {v: '2026-12-03'}, 'en-GB');
    expect(box().value).toBe('03/12/2026');
  });

  it.each(['2026-12-03T09:30:00Z', '2026-12-03T23:30:00-05:00'])('shows the date of %s', v => {
    mountDate({}, {v});
    expect(box().value).toBe('12/03/2026');
  });

  it.each([
    ['time', '09:30', '09:30'],
    ['datetime', '2026-12-03T09:30:00', '2026-12-03T09:30'],
  ])('shows an ISO value in %s mode', (type, value, shown) => {
    mountDate({type}, {v: value});
    expect(box().value).toBe(shown);
  });

  it('picks a day from the calendar', async () => {
    const {processor} = mountDate({}, {v: '2026-12-03'});
    await userEvent.click(part('trigger') as HTMLElement);
    await waitFor(() => expect(dayCell(15)).toBeTruthy());
    await userEvent.click(dayCell(15) as HTMLElement);
    expect(modelValue(processor, '/v')).toBe('2026-12-15');
    await waitFor(() =>
      expect(part('content')?.hasAttribute('data-state') && part('content')?.dataset.state).not.toBe('open'),
    );
  });

  it('writes a typed date', async () => {
    const {processor} = mountDate({}, {v: ''});
    await userEvent.type(box(), '12/20/2026');
    await userEvent.tab();
    expect(modelValue(processor, '/v')).toBe('2026-12-20');
  });

  it('writes nothing for an incomplete or wrong date, and puts the date back on leaving', async () => {
    const {processor} = mountDate({}, {v: '2026-12-03'});
    const retype = async (text: string) => {
      await userEvent.type(box(), text, {initialSelectionStart: 0, initialSelectionEnd: box().value.length});
      await userEvent.tab();
    };
    await retype('13/45/2026');
    expect(modelValue(processor, '/v')).toBe('2026-12-03');
    expect(box().value).toBe('12/03/2026');
    await retype('12/3');
    expect(modelValue(processor, '/v')).toBe('2026-12-03');
  });

  it('writes nothing for text that is not a date in an empty field', async () => {
    const {processor} = mountDate({}, {v: ''});
    await userEvent.type(box(), 'tomorrow');
    await userEvent.tab();
    expect(modelValue(processor, '/v')).toBe('');
    expect(box().value).toBe('');
  });

  it('writes an empty string when the box is emptied', async () => {
    const {processor} = mountDate({}, {v: '2026-12-03'});
    await userEvent.clear(box());
    await userEvent.tab();
    expect(modelValue(processor, '/v')).toBe('');
  });

  it('shows and reads the date in the Gregorian calendar whatever the locale', async () => {
    const {processor, actions} = mountDate({action: changed}, {v: '2026-12-03'}, 'th-TH');
    expect(box().value).toContain('2026');
    box().focus();
    await userEvent.tab();
    expect(modelValue(processor, '/v')).toBe('2026-12-03');
    expect(actions).toHaveLength(0);
  });

  it("reads a date typed in the locale's own digits", async () => {
    const {processor} = mountDate({}, {v: ''}, 'ar-EG');
    await userEvent.type(box(), '٢٠/١٢/٢٠٢٦');
    await userEvent.tab();
    expect(modelValue(processor, '/v')).toBe('2026-12-20');
  });

  it('keeps a bound date outside min and max, and writes nothing when the box is only left', async () => {
    const {processor, actions} = mountDate({max: '2026-12-31', action: changed}, {v: '2027-01-15'});
    expect(box().value).toBe('01/15/2027');
    box().focus();
    await userEvent.tab();
    expect(modelValue(processor, '/v')).toBe('2027-01-15');
    expect(actions).toHaveLength(0);
  });

  it('writes nothing for a typed date outside min and max', async () => {
    const {processor} = mountDate({min: '2026-12-01', max: '2026-12-31'}, {v: '2026-12-03'});
    await userEvent.type(box(), '01/15/2027', {initialSelectionStart: 0, initialSelectionEnd: box().value.length});
    await userEvent.tab();
    expect(modelValue(processor, '/v')).toBe('2026-12-03');
    expect(box().value).toBe('12/03/2026');
  });

  it.each([
    ['12/3/26', '2026-12-03'],
    ['12/3/76', '2076-12-03'],
    ['12/3/77', '1977-12-03'],
    ['12/3/99', '1999-12-03'],
  ])('reads %s with the century nearest today', async (text, written) => {
    vi.useFakeTimers({toFake: ['Date'], now: new Date(2026, 11, 5)});
    try {
      const {processor} = mountDate({}, {v: ''});
      await userEvent.type(box(), text);
      await userEvent.tab();
      expect(modelValue(processor, '/v')).toBe(written);
    } finally {
      vi.useRealTimers();
    }
  });

  it('writes and sends its action once for a typed date, on Enter and on leaving', async () => {
    const enter = mountDate({action: changed}, {v: ''});
    await userEvent.type(box(), '12/20/2026{Enter}');
    await userEvent.tab();
    expect(enter.actions).toHaveLength(1);
    cleanup();
    const leave = mountDate({action: changed}, {v: ''});
    await userEvent.type(box(), '12/20/2026');
    await userEvent.tab();
    box().focus();
    await userEvent.tab();
    expect(leave.actions).toHaveLength(1);
  });

  it('is disabled by a disabled Fieldset', async () => {
    const {processor} = renderMessages(
      surface(
        [
          {id: 'root', component: 'Fieldset', title: 'Booking', disabled: true, children: ['when']},
          {id: 'when', component: 'DateTimeInput', label: 'When', value: {'@path': '/v'}},
        ],
        {v: '2026-12-03'},
        ID,
      ),
      {catalog, theme: {locale: 'en-US'}},
    );
    expect(box().disabled).toBe(true);
    expect((part('trigger') as HTMLButtonElement).disabled).toBe(true);
    expect(part('clear-trigger')).toBeNull();
    await userEvent.click(part('trigger') as HTMLElement);
    expect(part('content')?.dataset.state).not.toBe('open');
    expect(modelValue(processor, '/v')).toBe('2026-12-03');
  });

  it('clears to an empty string', async () => {
    const {processor} = mountDate({}, {v: '2026-12-03'});
    await userEvent.click(part('clear-trigger') as HTMLElement);
    expect(modelValue(processor, '/v')).toBe('');
  });

  it('greys out days outside min and max', async () => {
    mountDate({min: '2026-12-05', max: '2026-12-20'}, {v: '2026-12-10'});
    await userEvent.click(part('trigger') as HTMLElement);
    await waitFor(() => expect(dayCell(10)).toBeTruthy());
    expect(dayCell(4)?.hasAttribute('data-disabled')).toBe(true);
    expect(dayCell(21)?.hasAttribute('data-disabled')).toBe(true);
    expect(dayCell(10)?.hasAttribute('data-disabled')).toBe(false);
  });

  it('leaves an unreadable value blank', () => {
    mountDate({}, {v: 'soon'});
    expect(box().value).toBe('');
    cleanup();
    mountDate({}, {v: '2026-02-30'});
    expect(box().value).toBe('');
  });

  it('takes a new date from the data model', async () => {
    const {processor} = mountDate({}, {v: '2026-12-03'});
    act(() => {
      processor.processMessages([
        {version: '1.0', updateDataModel: {surfaceId: 's1', path: '/v', value: '2027-01-02'}},
      ]);
    });
    await waitFor(() => expect(box().value).toBe('01/02/2027'));
  });

  it('writes nothing on mount', () => {
    const {processor} = mountDate({}, {v: '2026-12-03T09:30:00Z'});
    expect(modelValue(processor, '/v')).toBe('2026-12-03T09:30:00Z');
  });

  it('is disabled with the field', async () => {
    mountDate({disabled: true}, {v: '2026-12-03'});
    expect(box().disabled).toBe(true);
    expect((part('trigger') as HTMLButtonElement).disabled).toBe(true);
    expect((part('clear-trigger') as HTMLButtonElement | null)?.disabled ?? true).toBe(true);
  });
});

describe('Checkbox and Switch', () => {
  it.each(['Checkbox', 'Switch'])('%s shows the bound state and toggles it back', async component => {
    const {processor} = mount([{id: 'root', component, label: 'Agree', value: {'@path': '/v'}}], {v: true});
    const box = screen.getByLabelText('Agree') as HTMLInputElement;
    expect(box.checked).toBe(true);
    await userEvent.click(box);
    expect(modelValue(processor, '/v')).toBe(false);
  });
});

describe('PinInput and TagsInput and Rating', () => {
  it('PinInput takes a new code from the data model, but keeps its own boxes for the code it wrote', async () => {
    const {processor} = mount([{id: 'root', component: 'PinInput', label: 'Code', length: 4, value: {'@path': '/v'}}], {
      v: '12',
    });
    const boxes = () =>
      [...document.querySelectorAll<HTMLInputElement>('[data-scope="pin-input"][data-part="input"]')].map(b => b.value);
    act(() => {
      processor.processMessages([{version: '1.0', updateDataModel: {surfaceId: 's1', path: '/v', value: '9876'}}]);
    });
    await waitFor(() => expect(boxes()).toEqual(['9', '8', '7', '6']));
  });

  it('PinInput shows one box per character, hides them when masked', () => {
    mount([{id: 'root', component: 'PinInput', label: 'Code', length: 5, mask: true, value: {'@path': '/v'}}], {
      v: '12',
    });
    const boxes = [...document.querySelectorAll<HTMLInputElement>('[data-scope="pin-input"][data-part="input"]')];
    expect(boxes.map(b => b.value)).toEqual(['1', '2', '', '', '']);
    expect(boxes.every(b => b.type === 'password')).toBe(true);
  });

  it('TagsInput shows the bound entries and removes one', async () => {
    const {processor} = mount([{id: 'root', component: 'TagsInput', label: 'Labels', value: {'@path': '/v'}}], {
      v: ['billing', 'urgent'],
    });
    expect(screen.getByText('billing')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', {name: 'Delete tag billing', hidden: true}));
    expect(modelValue(processor, '/v')).toEqual(['urgent']);
  });

  it('Rating shows `count` stars', () => {
    mount([{id: 'root', component: 'Rating', label: 'Rate', count: 3, value: {'@path': '/v'}}], {v: 0});
    expect(screen.getAllByRole('radio')).toHaveLength(3);
  });
});

describe('choices', () => {
  it('Select, RadioGroup and SegmentedControl read options from a binding', async () => {
    for (const component of ['Select', 'RadioGroup', 'SegmentedControl']) {
      mount([{id: 'root', component, label: 'Size', options: {'@path': '/sizes'}, value: {'@path': '/v'}}], {
        v: 'sm',
        sizes: OPTIONS,
      });
      expect(screen.getAllByText('Large').length, component).toBeGreaterThan(0);
      cleanup();
    }
  });

  it('skips malformed options', () => {
    mount(
      [{id: 'root', component: 'RadioGroup', label: 'Size', options: {'@path': '/sizes'}, value: {'@path': '/v'}}],
      {v: '', sizes: [null, 3, {label: 'No value'}, {label: 'Ok', value: 'ok'}, {label: 'Dup', value: 'ok'}]},
    );
    expect(screen.getAllByRole('radio')).toHaveLength(1);
  });

  it('RadioGroup shows an option description', () => {
    mount(
      [
        {
          id: 'root',
          component: 'RadioGroup',
          label: 'Plan',
          options: [{label: 'Pro', value: 'pro', description: 'Billed yearly'}],
          value: {'@path': '/v'},
        },
      ],
      {v: ''},
    );
    expect(screen.getByText('Billed yearly')).toBeTruthy();
  });

  it('RadioGroup checks the bound option', () => {
    mount([{id: 'root', component: 'RadioGroup', label: 'Size', options: OPTIONS, value: {'@path': '/v'}}], {v: 'lg'});
    expect((screen.getByRole('radio', {name: 'Large'}) as HTMLInputElement).checked).toBe(true);
  });

  it('CheckboxGroup writes a string array and removes a cleared choice', async () => {
    const {processor} = mount(
      [{id: 'root', component: 'CheckboxGroup', label: 'Sizes', options: OPTIONS, value: {'@path': '/v'}}],
      {v: ['sm']},
    );
    await userEvent.click(screen.getByRole('checkbox', {name: 'Large'}));
    expect(modelValue(processor, '/v')).toEqual(['sm', 'lg']);
    await userEvent.click(screen.getByRole('checkbox', {name: 'Small'}));
    expect(modelValue(processor, '/v')).toEqual(['lg']);
  });

  it('CheckboxGroup variant chips renders toggle chips', async () => {
    const {processor} = mount(
      [
        {
          id: 'root',
          component: 'CheckboxGroup',
          label: 'Sizes',
          variant: 'chips',
          options: OPTIONS,
          value: {'@path': '/v'},
        },
      ],
      {v: ['sm']},
    );
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
    const small = screen.getByRole('button', {name: 'Small'});
    const large = screen.getByRole('button', {name: 'Large'});
    expect(small.getAttribute('aria-pressed')).toBe('true');
    expect(large.getAttribute('aria-pressed')).toBe('false');
    await userEvent.click(large);
    expect(modelValue(processor, '/v')).toEqual(['sm', 'lg']);
    await userEvent.click(small);
    expect(modelValue(processor, '/v')).toEqual(['lg']);
  });
});

describe('Fieldset', () => {
  const components = (extra: Record<string, unknown> = {}): A2uiComponent[] => [
    {
      id: 'root',
      component: 'Fieldset',
      title: 'Shipping address',
      description: 'Where it goes.',
      children: ['street', 'city'],
      ...extra,
    },
    {id: 'street', component: 'TextField', label: 'Street', value: {'@path': '/street'}},
    {id: 'city', component: 'TextField', label: 'City', value: {'@path': '/city'}},
  ];

  it('groups its children under a title and a description', () => {
    mount(components(), {street: '', city: ''});
    const group = screen.getByRole('group', {name: /Shipping address/});
    expect(within(group).getByLabelText('Street')).toBeTruthy();
    expect(within(group).getByLabelText('City')).toBeTruthy();
    expect(screen.getByText('Where it goes.')).toBeTruthy();
  });

  it('disabled makes every input in it read-only', () => {
    mount(components({disabled: true}), {street: '', city: ''});
    // A disabled fieldset disables its descendants natively, which `:disabled` reports.
    expect(screen.getByLabelText('Street').matches(':disabled')).toBe(true);
    expect(screen.getByLabelText('City').matches(':disabled')).toBe(true);
  });
});

/** The CSS rules that apply to an element through its generated class names. */
function cssOf(el: Element): string {
  const classes = [...el.classList];
  return [...document.styleSheets]
    .flatMap(sheet => [...sheet.cssRules])
    .filter(rule => classes.some(c => rule.cssText.includes(`.${c}`)))
    .map(rule => rule.cssText)
    .join('\n');
}

describe('Button', () => {
  it('takes action right after label, so an agent calling Button("Save", action) positionally fills action', () => {
    const button = FAMILIES.inputs.apis.find(api => api.name === 'Button')!;
    expect(Object.keys((button.schema as unknown as {shape: Record<string, unknown>}).shape).slice(0, 2)).toEqual([
      'label',
      'action',
    ]);
  });

  it('without an action renders and sends nothing when pressed', async () => {
    const {actions} = mount([{id: 'root', component: 'Button', label: 'Open'}]);
    await userEvent.click(screen.getByRole('button', {name: 'Open'}));
    expect(actions).toEqual([]);
  });

  const press = {event: {name: 'press', context: {id: '1042'}}};

  it('renders its label and sends its action', async () => {
    const {actions} = mount([{id: 'root', component: 'Button', label: 'Save', action: press}]);
    await userEvent.click(screen.getByRole('button', {name: 'Save'}));
    expect(actions).toHaveLength(1);
    expect(actions[0]).toMatchObject({name: 'press', context: {id: '1042'}});
  });

  it('renders an icon beside the label', () => {
    mount([{id: 'root', component: 'Button', label: 'Save', icon: 'star', action: press}]);
    expect(screen.getByRole('button', {name: /Save/}).querySelector('svg')).not.toBeNull();
  });

  it('disabled blocks the action', async () => {
    const {actions} = mount([{id: 'root', component: 'Button', label: 'Save', disabled: true, action: press}]);
    const button = screen.getByRole('button', {name: 'Save'}) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    await userEvent.click(button);
    expect(actions).toHaveLength(0);
  });

  it('with @checks stays disabled while a check fails and says why, then sends its action once they pass', async () => {
    const required = {
      condition: {'@call': 'required', args: {value: {'@path': '/email'}}},
      message: 'Enter an email first',
    };
    const {actions, processor} = mount(
      [
        {id: 'root', component: 'Column', children: ['email', 'submit']},
        {id: 'email', component: 'TextField', label: 'Email', value: {'@path': '/email'}},
        {id: 'submit', component: 'Button', label: 'Submit', action: press, '@checks': [required]},
      ],
      {email: ''},
    );
    const submit = screen.getByRole('button', {name: 'Submit'}) as HTMLButtonElement;
    expect(submit.disabled).toBe(true);
    expect(screen.getByText('Enter an email first')).toBeTruthy();
    await userEvent.click(submit);
    expect(actions).toHaveLength(0);

    await userEvent.type(screen.getByLabelText('Email'), 'pat@example.com');
    expect(modelValue(processor, '/email')).toBe('pat@example.com');
    expect(submit.disabled).toBe(false);
    expect(screen.queryByText('Enter an email first')).toBeNull();
    await userEvent.click(submit);
    expect(actions).toHaveLength(1);
  });

  it('tone error uses the red palette, the default does not', () => {
    mount([{id: 'root', component: 'Button', label: 'Delete', tone: 'error', action: press}]);
    const red = screen.getByRole('button', {name: 'Delete'});
    expect(cssOf(red)).toMatch(/red/);
    cleanup();
    mount([{id: 'root', component: 'Button', label: 'Delete', action: press}]);
    expect(cssOf(screen.getByRole('button', {name: 'Delete'}))).not.toMatch(/red/);
  });

  it('variant and size change how it looks', () => {
    const classOf = (extra: Record<string, unknown>) => {
      mount([{id: 'root', component: 'Button', label: 'Go', action: press, ...extra}]);
      const c = screen.getByRole('button', {name: 'Go'}).className;
      cleanup();
      return c;
    };
    expect(classOf({variant: 'ghost'})).not.toBe(classOf({variant: 'solid'}));
    expect(classOf({size: 'lg'})).not.toBe(classOf({size: 'sm'}));
  });
});

describe('Menu', () => {
  const items = [
    {label: 'Duplicate order', icon: 'edit', action: {event: {name: 'duplicate', context: {id: '1042'}}}},
    {label: 'Cancel order', tone: 'error', action: {event: {name: 'cancel', context: {id: '1042'}}}},
  ];

  it('opens from its button and each item sends its own action', async () => {
    const {actions} = mount([{id: 'root', component: 'Menu', label: 'Actions', items}]);
    await userEvent.click(screen.getByRole('button', {name: 'Actions'}));
    await userEvent.click(await screen.findByRole('menuitem', {name: /Cancel order/}));
    expect(actions).toHaveLength(1);
    expect(actions[0]).toMatchObject({name: 'cancel', context: {id: '1042'}});
    await userEvent.click(screen.getByRole('button', {name: 'Actions'}));
    await userEvent.click(await screen.findByRole('menuitem', {name: /Duplicate order/}));
    expect(actions[1]).toMatchObject({name: 'duplicate', context: {id: '1042'}});
  });

  it('colours tone error items red and leaves the rest alone', async () => {
    mount([{id: 'root', component: 'Menu', label: 'Actions', items}]);
    await userEvent.click(screen.getByRole('button', {name: 'Actions'}));
    const red = await screen.findByRole('menuitem', {name: /Cancel order/});
    const plain = screen.getByRole('menuitem', {name: /Duplicate order/});
    expect(red.getAttribute('data-tone')).toBe('error');
    expect(plain.getAttribute('data-tone')).toBeNull();
    expect(red.className).not.toBe(plain.className);
  });

  it("resolves @path references in an item's action context", async () => {
    const withPath = [{label: 'Cancel order', action: {event: {name: 'cancel', context: {id: {'@path': '/id'}}}}}];
    const {actions} = mount([{id: 'root', component: 'Menu', label: 'Actions', items: withPath}], {id: '1042'});
    await userEvent.click(screen.getByRole('button', {name: 'Actions'}));
    await userEvent.click(await screen.findByRole('menuitem', {name: /Cancel order/}));
    await waitFor(() => expect(actions).toHaveLength(1));
    expect(actions[0]).toMatchObject({name: 'cancel', context: {id: '1042'}});
  });

  it("runs an item's function call, such as openUrl, and sends nothing to the agent", async () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    try {
      const withCall = [
        {
          label: 'Open order',
          action: {functionCall: {call: 'openUrl', args: {url: 'https://example.com/orders/1042'}}},
        },
      ];
      const {actions} = mount([{id: 'root', component: 'Menu', label: 'Actions', items: withCall}]);
      expect(open).not.toHaveBeenCalled();
      await userEvent.click(screen.getByRole('button', {name: 'Actions'}));
      await userEvent.click(await screen.findByRole('menuitem', {name: /Open order/}));
      await waitFor(() => expect(open).toHaveBeenCalledTimes(1));
      expect(open.mock.calls[0]?.[0]).toBe('https://example.com/orders/1042');
      expect(actions).toHaveLength(0);
    } finally {
      open.mockRestore();
    }
  });

  it('reads items from a binding and skips malformed entries', async () => {
    mount([{id: 'root', component: 'Menu', label: 'More', items: {'@path': '/items'}}], {
      items: [null, {label: ''}, 4, {label: 'Archive'}],
    });
    await userEvent.click(screen.getByRole('button', {name: 'More'}));
    const entries = await screen.findAllByRole('menuitem');
    expect(entries.map(e => e.textContent)).toEqual(['Archive']);
  });
});

describe('samples', () => {
  type Sample = {title: string; messages: unknown[]};
  const dir = join(import.meta.dirname, '../../samples/chakra');
  const toThisCatalog = (m: unknown) =>
    typeof m === 'object' && m !== null && 'createSurface' in m
      ? {...m, createSurface: {...(m as {createSurface: object}).createSurface, catalogId: ID}}
      : m;
  let errorSpy: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => errorSpy.mockRestore());

  it.each(FAMILIES.inputs.apis.map(a => a.name))(
    '%s has at least two samples that render without console errors',
    async name => {
      const samples = JSON.parse(readFileSync(join(dir, `${name}.json`), 'utf8')) as Sample[];
      expect(samples.length).toBeGreaterThanOrEqual(2);
      for (const sample of samples) {
        expect(() => renderMessages(sample.messages.map(toThisCatalog), {catalog}), sample.title).not.toThrow();
        await act(async () => {});
        cleanup();
      }
      expect(errorSpy.mock.calls).toEqual([]);
    },
  );
});

describe('Select', () => {
  const select = (model: Record<string, unknown>, extra: Record<string, unknown> = {}, messages = {}) =>
    renderMessages(
      surface(
        [{id: 'root', component: 'Select', label: 'Size', options: OPTIONS, value: {'@path': '/v'}, ...extra}],
        model,
        ID,
      ),
      {catalog, theme: {messages}},
    );
  const box = () => screen.getByRole<HTMLInputElement>('combobox', {name: 'Size'});
  const write = (processor: Processor, path: string, value: unknown) =>
    act(() => {
      processor.processMessages([{version: '1.0', updateDataModel: {surfaceId: 's1', path, value}}]);
    });

  it('shows its placeholder in the empty box', () => {
    select({v: ''}, {placeholder: 'Pick one'});
    expect(box().getAttribute('placeholder')).toBe('Pick one');
  });

  it("shows the chosen option's label", () => {
    select({v: 'lg'});
    expect(box().value).toBe('Large');
  });

  it('follows a value written from outside', async () => {
    const {processor} = select({v: 'sm'});
    write(processor, '/v', 'lg');
    await waitFor(() => expect(box().value).toBe('Large'));
  });

  it('shows the label once bound options arrive', async () => {
    const {processor} = select({v: 'lg', sizes: []}, {options: {'@path': '/sizes'}});
    write(processor, '/sizes', OPTIONS);
    await waitFor(() => expect(box().value).toBe('Large'));
  });

  it('filters by label as the user types', async () => {
    select({v: ''});
    await userEvent.type(box(), 'LAR');
    const options = await screen.findAllByRole('option');
    expect(options.map(o => o.textContent)).toEqual(['Large']);
  });

  it('says No matches, or the provider text', async () => {
    select({v: ''});
    await userEvent.type(box(), 'zzz');
    expect(await screen.findByText('No matches')).toBeTruthy();
    cleanup();
    select({v: ''}, {}, {noMatches: 'Nothing'});
    await userEvent.type(box(), 'zzz');
    expect(await screen.findByText('Nothing')).toBeTruthy();
  });

  it('drops typed text that is not picked', async () => {
    const {processor} = select({v: 'lg'});
    await userEvent.clear(box());
    await userEvent.type(box(), 'xy');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(box().value).toBe('Large'));
    expect(modelValue(processor, '/v')).toBe('lg');
  });

  it('drops typed text when nothing is chosen', async () => {
    const {processor} = select({v: ''});
    await userEvent.type(box(), 'xy');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(box().value).toBe(''));
    expect(modelValue(processor, '/v')).toBe('');
  });

  it('clears to an empty string', async () => {
    const {processor} = select({v: 'lg'});
    const clear = document.querySelector<HTMLElement>('[data-scope="combobox"][data-part="clear-trigger"]');
    expect(clear).not.toBeNull();
    await userEvent.click(clear!);
    await waitFor(() => expect(modelValue(processor, '/v')).toBe(''));
  });

  it('hides an inactive option but shows it when chosen', async () => {
    select(
      {v: 'ann'},
      {
        options: [
          {label: 'Ann', value: 'ann', inactive: true},
          {label: 'Ben', value: 'ben'},
        ],
      },
    );
    expect(box().value).toBe('Ann (inactive)');
    await userEvent.click(box());
    const options = await screen.findAllByRole('option');
    expect(options.map(o => o.textContent)).toEqual(['Ben']);
  });

  it('marks an inactive choice with the provider text', () => {
    select({v: 'ann'}, {options: [{label: 'Ann', value: 'ann', inactive: true}]}, {inactive: '(deactivated)'});
    expect(box().value).toBe('Ann (deactivated)');
  });

  it('shows an option whose value is empty as chosen', () => {
    select(
      {v: ''},
      {
        options: [
          {label: 'Any', value: ''},
          {label: 'Small', value: 'sm'},
        ],
      },
    );
    expect(box().value).toBe('Any');
  });

  it('searches from scratch when the user types over a chosen label', async () => {
    select({v: 'lg'});
    // The caret after the label, where the browser leaves it once the list opens.
    await userEvent.type(box(), 'Sma', {initialSelectionStart: 5, initialSelectionEnd: 5});
    const options = await screen.findAllByRole('option');
    expect(options.map(o => o.textContent)).toEqual(['Small']);
  });

  it('picks the first match on Enter after typing', async () => {
    const {processor} = select({v: ''});
    await userEvent.type(box(), 'lar');
    await screen.findByRole('option', {name: 'Large'});
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(modelValue(processor, '/v')).toBe('lg'));
  });

  it('keeps every key when the user types fast', async () => {
    // Ark writes the box's text in an effect; in jsdom it ran a key late and wrote over the newest one ("larg" → "lag").
    const user = userEvent.setup();
    select({v: ''});
    await user.click(box());
    await user.keyboard('larg');
    expect(box().value).toBe('larg');
  });

  it('picks the match, not the old choice, on Enter right after typing', async () => {
    // Opening the list highlights the chosen option a frame later; keys typed within that frame must win over it.
    // Frames are held back until the keys are in, as when a machine is slow or the typing fast.
    const held: FrameRequestCallback[] = [];
    const raf = vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation(cb => held.push(cb));
    try {
      const user = userEvent.setup();
      const {processor} = select({v: 'sm'});
      await user.click(box());
      await user.keyboard('lar');
      act(() => held.splice(0).forEach(cb => cb(0)));
      await user.keyboard('{Enter}');
      await waitFor(() => expect(modelValue(processor, '/v')).toBe('lg'));
    } finally {
      raf.mockRestore();
    }
  });

  it('shows an unknown value as itself', () => {
    select({v: 'zz'});
    expect(box().value).toBe('zz');
  });

  it('shows option descriptions under their labels', async () => {
    select({v: ''}, {options: [{label: 'Pro', value: 'pro', description: 'Billed yearly'}]});
    await userEvent.click(box());
    expect(await screen.findByText('Billed yearly')).toBeTruthy();
  });
});

describe('MultiSelect', () => {
  const THREE = [
    {label: 'Small', value: 'sm'},
    {label: 'Medium', value: 'md'},
    {label: 'Large', value: 'lg'},
  ];
  const multi = (model: Record<string, unknown>, extra: Record<string, unknown> = {}, messages = {}) =>
    renderMessages(
      surface(
        [{id: 'root', component: 'MultiSelect', label: 'Sizes', options: THREE, value: {'@path': '/v'}, ...extra}],
        model,
        ID,
      ),
      {catalog, theme: {messages}},
    );
  const box = () => screen.getByRole<HTMLInputElement>('combobox', {name: 'Sizes'});
  const chips = () =>
    [...document.querySelectorAll('[data-scope="tag"][data-part="label"], .chakra-tag__label')].map(c => c.textContent);
  const pick = async (name: string) => userEvent.click(await screen.findByRole('option', {name}));

  it('adds in pick order and keeps the list open', async () => {
    const {processor} = multi({v: []});
    await userEvent.click(box());
    await pick('Large');
    await waitFor(() => expect(modelValue(processor, '/v')).toEqual(['lg']));
    expect(box().value).toBe('');
    await pick('Small');
    await waitFor(() => expect(modelValue(processor, '/v')).toEqual(['lg', 'sm']));
  });

  it('clears the search after a pick', async () => {
    const {processor} = multi({v: []});
    await userEvent.type(box(), 'lar');
    await pick('Large');
    await waitFor(() => expect(modelValue(processor, '/v')).toEqual(['lg']));
    expect(box().value).toBe('');
  });

  it('adds the first match on Enter after typing', async () => {
    const {processor} = multi({v: ['sm']});
    await userEvent.type(box(), 'lar');
    await screen.findByRole('option', {name: 'Large'});
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(modelValue(processor, '/v')).toEqual(['sm', 'lg']));
  });

  it('keeps every key when the user types fast, and Enter adds the match', async () => {
    const user = userEvent.setup();
    const {processor} = multi({v: []});
    await user.click(box());
    await user.keyboard('larg');
    expect(box().value).toBe('larg');
    await user.keyboard('{Enter}');
    await waitFor(() => expect(modelValue(processor, '/v')).toEqual(['lg']));
  });

  it('removes a ticked option when it is picked again', async () => {
    const {processor} = multi({v: ['lg']});
    await userEvent.click(box());
    await pick('Large');
    await waitFor(() => expect(modelValue(processor, '/v')).toEqual([]));
  });

  it('shows chips with remove buttons', async () => {
    const {processor} = multi({v: ['sm', 'lg']});
    expect(chips()).toEqual(['Small', 'Large']);
    await userEvent.click(screen.getByRole('button', {name: 'Remove Small'}));
    await waitFor(() => expect(modelValue(processor, '/v')).toEqual(['lg']));
    cleanup();
    multi({v: ['lg']}, {}, {remove: 'Drop'});
    expect(screen.getByRole('button', {name: 'Drop Large'})).toBeTruthy();
  });

  it('moves focus to the next chip after a remove, and to the box after the last', async () => {
    multi({v: ['sm', 'lg']});
    await userEvent.click(screen.getByRole('button', {name: 'Remove Small'}));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', {name: 'Remove Large'})));
    await userEvent.click(screen.getByRole('button', {name: 'Remove Large'}));
    await waitFor(() => expect(document.activeElement).toBe(box()));
  });

  it('moves focus to the chip before when the last one is removed', async () => {
    multi({v: ['sm', 'lg']});
    await userEvent.click(screen.getByRole('button', {name: 'Remove Large'}));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', {name: 'Remove Small'})));
  });

  it('removes the last chip on Backspace in an empty box', async () => {
    const {processor} = multi({v: ['sm', 'lg']});
    await userEvent.click(box());
    await userEvent.keyboard('{Backspace}');
    await waitFor(() => expect(modelValue(processor, '/v')).toEqual(['sm']));
  });

  it('keeps the chips when Backspace deletes typed text', async () => {
    const {processor} = multi({v: ['sm', 'lg']});
    await userEvent.type(box(), 'x{Backspace}');
    expect(modelValue(processor, '/v')).toEqual(['sm', 'lg']);
  });

  it('disables unchosen options at max and says so', async () => {
    const {processor} = multi({v: ['sm', 'md']}, {max: 2});
    await userEvent.click(box());
    const large = await screen.findByRole('option', {name: 'Large'});
    expect(large.getAttribute('aria-disabled') === 'true' || large.hasAttribute('data-disabled')).toBe(true);
    expect(screen.getByText('Up to 2')).toBeTruthy();
    await pick('Small');
    await waitFor(() => expect(modelValue(processor, '/v')).toEqual(['md']));
  });

  it('says the max in the provider text', async () => {
    multi({v: ['sm', 'md']}, {max: 2}, {maxChoices: 'Max {max}'});
    await userEvent.click(box());
    expect(await screen.findByText('Max 2')).toBeTruthy();
  });

  it('still removes when over max', async () => {
    const {processor} = multi({v: ['sm', 'lg']}, {max: 1});
    expect(chips()).toEqual(['Small', 'Large']);
    await userEvent.click(screen.getByRole('button', {name: 'Remove Large'}));
    await waitFor(() => expect(modelValue(processor, '/v')).toEqual(['sm']));
  });

  it('shows an unknown or inactive chosen value', async () => {
    multi(
      {v: ['ann', 'zz']},
      {
        options: [
          {label: 'Ann', value: 'ann', inactive: true},
          {label: 'Ben', value: 'ben'},
        ],
      },
    );
    expect(chips()).toEqual(['Ann (inactive)', 'zz']);
    await userEvent.click(box());
    const options = await screen.findAllByRole('option');
    expect(options.map(o => o.textContent)).toEqual(['Ben']);
  });

  it('keeps an unknown value when another is picked', async () => {
    const {processor} = multi({v: ['zz']});
    await userEvent.click(box());
    await pick('Large');
    await waitFor(() => expect(modelValue(processor, '/v')).toEqual(['zz', 'lg']));
  });

  it('reads a messy bound value', async () => {
    const {processor} = multi({v: ['sm', 'sm', 3, null]});
    expect(chips()).toEqual(['Small', '3']);
    await userEvent.click(box());
    await pick('Large');
    await waitFor(() => expect(modelValue(processor, '/v')).toEqual(['sm', '3', 'lg']));
  });

  it('reads a missing value as nothing chosen', () => {
    multi({});
    expect(chips()).toEqual([]);
  });

  it('is disabled, chips included', () => {
    multi({v: ['sm']}, {disabled: true});
    expect(box().disabled).toBe(true);
    expect((screen.getByRole('button', {name: 'Remove Small'}) as HTMLButtonElement).disabled).toBe(true);
  });

  it('drops typed text that is not picked', async () => {
    multi({v: []});
    await userEvent.type(box(), 'xy');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(box().value).toBe(''));
  });
});
