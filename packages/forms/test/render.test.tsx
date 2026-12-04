import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {z} from 'zod';
import {act, cleanup, fireEvent, screen, waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {createChakraCatalog} from '@jwcarman/a2ui-chakra';
import {defineCatalog} from '@jwcarman/a2ui-chakra/catalog';
import {renderMessages, surface} from '@jwcarman/a2ui-chakra/testing';
import {forms} from '../src/catalog';
import {formsUi} from '../src';

afterEach(cleanup);

const def = defineCatalog({id: 'https://example.test/forms/v1', collections: [forms]});
const catalog = createChakraCatalog(def, [formsUi]);
const mount = (components: Parameters<typeof surface>[0], model: Record<string, unknown> = {}) => renderMessages(surface(components, model, def.id), {catalog});

// What a model could send despite the catalog. The processor rejects it against the schemas, so to reach the
// components with malformed data the same implementations are mounted under permissive schemas. They must still
// render, never throw.
const loose = {schema: z.object({}).passthrough()};
const laxDef = defineCatalog({id: 'https://example.test/lax/v1', collections: [{...forms, apis: forms.apis.map(a => ({name: a.name, ...loose}))}]});
const laxCatalog = createChakraCatalog(laxDef, [{...formsUi, implementations: formsUi.implementations.map(i => ({...i, schema: loose.schema}))}]);
const mountLax = (components: Parameters<typeof surface>[0], model: Record<string, unknown> = {}) =>
  renderMessages(surface(components, model, laxDef.id), {catalog: laxCatalog});

/** The value of `path` in surface s1's data model, read through the processor. */
function modelValue(processor: ReturnType<typeof renderMessages>['processor'], path: string): unknown {
  const s = processor.model.surfacesMap.get('s1');
  if (!s) throw new Error('surface s1 missing');
  return s.dataModel.get(path);
}

/** A `required` check on `path`, failing with `message`. */
const required = (path: string, message: string) => [{condition: {'@call': 'required', args: {value: {'@path': path}}}, message}];

const event = (name: string, context?: Record<string, unknown>) => ({event: context ? {name, context} : {name}});

/** Records the bound value at `path` at the moment each action leaves the surface. */
function valuesWhenSent(processor: ReturnType<typeof renderMessages>['processor'], path: string): unknown[] {
  const seen: unknown[] = [];
  const s = processor.model.surfacesMap.get('s1');
  if (!s) throw new Error('surface s1 missing');
  s.onAction.subscribe(() => {
    seen.push(s.dataModel.get(path));
  });
  return seen;
}

describe('Switch', () => {
  it('shows the bound state and writes a boolean when toggled', async () => {
    const {processor} = mount([{id: 'root', component: 'Switch', label: 'Email notifications', value: {'@path': '/on'}}], {on: true});
    const box = screen.getByLabelText('Email notifications') as HTMLInputElement;
    expect(box.checked).toBe(true);
    await userEvent.click(box);
    expect(modelValue(processor, '/on')).toBe(false);
    await userEvent.click(box);
    expect(modelValue(processor, '/on')).toBe(true);
  });

  it('writes the value first, then sends the action with the new value in its context', async () => {
    const {processor, actions} = mount(
      [{id: 'root', component: 'Switch', label: 'Dark mode', value: {'@path': '/dark'}, action: event('applySetting', {dark: {'@path': '/dark'}})}],
      {dark: false},
    );
    const seen = valuesWhenSent(processor, '/dark');
    await userEvent.click(screen.getByLabelText('Dark mode'));
    expect(seen).toEqual([true]);
    expect(actions).toHaveLength(1);
    expect(actions[0]).toMatchObject({name: 'applySetting', context: {dark: true}});
  });

  it('sends nothing without an action', async () => {
    const {processor, actions} = mount([{id: 'root', component: 'Switch', label: 'Dark mode', value: {'@path': '/dark'}}], {dark: false});
    await userEvent.click(screen.getByLabelText('Dark mode'));
    expect(modelValue(processor, '/dark')).toBe(true);
    expect(actions).toHaveLength(0);
  });

  it('reads anything but true as off', () => {
    mountLax([{id: 'root', component: 'Switch', label: 'Dark mode', value: {'@path': '/on'}}], {on: 'yes'});
    expect((screen.getByLabelText('Dark mode') as HTMLInputElement).checked).toBe(false);
  });

  it('shows the message of a failing check and marks the field invalid', () => {
    mount([{id: 'root', component: 'Switch', label: 'Accept updates', value: {'@path': '/on'}, '@checks': required('/name', 'Enter a name first.')}], {on: false, name: ''});
    expect(screen.getByText('Enter a name first.')).toBeTruthy();
    expect(screen.getByLabelText('Accept updates').getAttribute('aria-invalid')).toBe('true');
  });
});

describe('Select', () => {
  const options = [
    {label: 'Canada', value: 'ca'},
    {label: 'Mexico', value: 'mx'},
    {label: 'United States', value: 'us'},
  ];

  it('writes the chosen option value', async () => {
    const {processor} = mount([{id: 'root', component: 'Select', label: 'Country', options, value: {'@path': '/country'}}], {country: 'us'});
    const select = screen.getByLabelText('Country') as HTMLSelectElement;
    expect(select.value).toBe('us');
    expect(screen.queryByRole('option', {name: ''})).toBeNull();
    await userEvent.selectOptions(select, 'mx');
    expect(modelValue(processor, '/country')).toBe('mx');
  });

  it('shows the placeholder as an empty first option while nothing is chosen', () => {
    mount([{id: 'root', component: 'Select', label: 'Country', options, placeholder: 'Choose a country', value: {'@path': '/country'}}], {country: ''});
    const select = screen.getByLabelText('Country') as HTMLSelectElement;
    expect(select.value).toBe('');
    expect(select.options[0]?.textContent).toBe('Choose a country');
    expect(select.options[0]?.value).toBe('');
  });

  it('shows a blank option rather than pretending the first one is chosen when the value matches no option', () => {
    mount([{id: 'root', component: 'Select', label: 'Country', options, value: {'@path': '/country'}}], {country: 'fr'});
    const select = screen.getByLabelText('Country') as HTMLSelectElement;
    expect(select.options).toHaveLength(4);
    expect(select.value).toBe('');
  });

  it('skips malformed options, keeps the first of repeated values, and shows the value when the label is missing', () => {
    mountLax([
      {
        id: 'root',
        component: 'Select',
        label: 'Size',
        options: [null, 'x', [], {label: 'Small', value: 's'}, {label: 'Again', value: 's'}, {value: 'm'}, {label: 'No value'}],
        value: {'@path': '/size'},
      },
    ]);
    const select = screen.getByLabelText('Size') as HTMLSelectElement;
    expect([...select.options].map(o => o.textContent)).toEqual(['', 'Small', 'm']);
  });

  it('renders no options when options is not a list', () => {
    mountLax([{id: 'root', component: 'Select', label: 'Size', options: 'nope', value: 's'}]);
    expect((screen.getByLabelText('Size') as HTMLSelectElement).options).toHaveLength(1);
  });

  it('applies accessibility attributes to the dropdown', () => {
    mount([{id: 'root', component: 'Select', label: 'Country', options, value: {'@path': '/country'}, '@accessibility': {label: 'Shipping country'}}], {country: 'ca'});
    expect(screen.getByRole('combobox', {name: 'Shipping country'})).toBeTruthy();
  });

  it('shows the message of a failing check', () => {
    mount([{id: 'root', component: 'Select', label: 'Country', options, value: {'@path': '/country'}, checks: required('/country', 'Choose a country.')}], {country: ''});
    expect(screen.getByText('Choose a country.')).toBeTruthy();
  });
});

describe('NumberInput', () => {
  it('writes a number, never text, as the user types', async () => {
    const {processor} = mount([{id: 'root', component: 'NumberInput', label: 'Quantity', value: {'@path': '/qty'}}], {qty: null});
    await userEvent.type(screen.getByLabelText('Quantity'), '12');
    expect(modelValue(processor, '/qty')).toBe(12);
  });

  it('clears the value in the data model when the field is emptied, so a required check fails', async () => {
    const {processor} = mount([{id: 'root', component: 'NumberInput', label: 'Quantity', value: {'@path': '/qty'}, checks: required('/qty', 'Enter a quantity.')}], {qty: 3});
    const input = screen.getByLabelText('Quantity') as HTMLInputElement;
    expect(input.value).toBe('3');
    expect(screen.queryByText('Enter a quantity.')).toBeNull();
    await userEvent.clear(input);
    expect(input.value).toBe('');
    expect(modelValue(processor, '/qty') ?? null).toBeNull();
    await waitFor(() => expect(screen.getByText('Enter a quantity.')).toBeTruthy());
  });

  // Whether jsdom shows "-" in the field mid-entry depends on when zag syncs the DOM input, so this asserts the data
  // model (the contract) and the finished entry. In a browser the field keeps showing "-" (checked in the gallery).
  it('writes nothing for a partial entry, then the number once it parses', async () => {
    const {processor} = mount([{id: 'root', component: 'NumberInput', label: 'Quantity', value: {'@path': '/qty'}}], {qty: 3});
    const input = screen.getByLabelText('Quantity') as HTMLInputElement;
    await userEvent.clear(input);
    await userEvent.type(input, '-');
    expect(modelValue(processor, '/qty') ?? null).toBeNull();
    await userEvent.type(input, '4');
    expect(modelValue(processor, '/qty')).toBe(-4);
  });

  it('steps by step and stops at max', async () => {
    const {processor} = mount([{id: 'root', component: 'NumberInput', label: 'Guests', min: 1, max: 6, step: 2, value: {'@path': '/guests'}}], {guests: 3});
    const up = screen.getByRole('button', {name: 'increment value'});
    await userEvent.click(up);
    expect(modelValue(processor, '/guests')).toBe(5);
    await userEvent.click(up);
    expect(modelValue(processor, '/guests')).toBe(6);
    await userEvent.click(screen.getByRole('button', {name: 'decrease value'}));
    expect(modelValue(processor, '/guests')).toBe(4);
  });

  it('reads a bound numeric string as a number and anything else as empty', () => {
    mount(
      [
        {id: 'root', component: 'Column', children: ['a', 'b', 'c']},
        {id: 'a', component: 'NumberInput', label: 'A', value: {'@path': '/a'}},
        {id: 'b', component: 'NumberInput', label: 'B', value: {'@path': '/b'}},
        {id: 'c', component: 'NumberInput', label: 'C', value: {'@path': '/c'}},
      ],
      {a: '7', b: {n: 1}, c: Number.NaN},
    );
    expect((screen.getByLabelText('A') as HTMLInputElement).value).toBe('7');
    expect((screen.getByLabelText('B') as HTMLInputElement).value).toBe('');
    expect((screen.getByLabelText('C') as HTMLInputElement).value).toBe('');
  });

  it('shows a new value from the data model', async () => {
    const {processor} = mount([{id: 'root', component: 'NumberInput', label: 'Quantity', value: {'@path': '/qty'}}], {qty: 1});
    act(() => {
      processor.processMessages([{version: '1.0', updateDataModel: {surfaceId: 's1', path: '/qty', value: 9}}]);
    });
    // The input is updated on the next animation frame.
    await waitFor(() => expect((screen.getByLabelText('Quantity') as HTMLInputElement).value).toBe('9'));
  });

  it('shows the message of a failing check', () => {
    mount([{id: 'root', component: 'NumberInput', label: 'Quantity', value: {'@path': '/qty'}, checks: required('/qty', 'Enter a quantity.')}], {qty: null});
    expect(screen.getByText('Enter a quantity.')).toBeTruthy();
  });
});

describe('PinInput', () => {
  const boxes = () => [...document.querySelectorAll<HTMLInputElement>('[data-scope="pin-input"][data-part="input"]')];

  it('renders six boxes by default, labelled as one group, and writes the code as it is typed', async () => {
    const {processor} = mount([{id: 'root', component: 'PinInput', label: 'Verification code', value: {'@path': '/code'}}], {code: ''});
    expect(screen.getByRole('group', {name: 'Verification code'})).toBeTruthy();
    expect(boxes()).toHaveLength(6);
    await userEvent.click(boxes()[0]!);
    await userEvent.keyboard('12');
    expect(modelValue(processor, '/code')).toBe('12');
    await userEvent.keyboard('34ab');
    expect(modelValue(processor, '/code')).toBe('1234ab');
  });

  it('keeps the later characters in place when a middle box is cleared', async () => {
    const {processor} = mount([{id: 'root', component: 'PinInput', label: 'Code', value: {'@path': '/code'}}], {code: ''});
    await userEvent.click(boxes()[0]!);
    await userEvent.keyboard('123456');
    expect(modelValue(processor, '/code')).toBe('123456');
    // Empty box 3 the way an input method or autofill does: a plain input of '' (Backspace and Delete are handled by
    // Chakra's pin input itself, which closes the gap on purpose).
    await userEvent.click(boxes()[2]!);
    fireEvent.input(boxes()[2]!, {target: {value: ''}});
    await waitFor(() => expect(modelValue(processor, '/code')).toBe('12456'));
    await act(async () => {});
    expect(boxes().map(b => b.value)).toEqual(['1', '2', '', '4', '5', '6']);
    expect(boxes()[3]!.value).toBe('4');
  });

  it('shows a new code from the data model', async () => {
    const {processor} = mount([{id: 'root', component: 'PinInput', label: 'Code', length: 4, value: {'@path': '/code'}}], {code: '12'});
    act(() => {
      processor.processMessages([{version: '1.0', updateDataModel: {surfaceId: 's1', path: '/code', value: '9876'}}]);
    });
    await waitFor(() => expect(boxes().map(b => b.value)).toEqual(['9', '8', '7', '6']));
  });

  it('shows the bound code, one character per box', () => {
    mount([{id: 'root', component: 'PinInput', label: 'Code', length: 4, value: {'@path': '/code'}}], {code: '987'});
    expect(boxes().map(b => (b as HTMLInputElement).value)).toEqual(['9', '8', '7', '']);
  });

  it('clamps the length to 4..8 and masks when asked', () => {
    const count = (length: unknown) => {
      mountLax([{id: 'root', component: 'PinInput', label: 'Code', length, mask: true, value: ''}]);
      const n = boxes().length;
      const types = boxes().map(b => (b as HTMLInputElement).type);
      cleanup();
      return {n, types};
    };
    expect(count(2).n).toBe(4);
    expect(count(12).n).toBe(8);
    expect(count('x').n).toBe(6);
    expect(count(5).types.every(t => t === 'password')).toBe(true);
  });

  it('shows the message of a failing check', () => {
    mount([{id: 'root', component: 'PinInput', label: 'Code', value: {'@path': '/code'}, checks: required('/code', 'Enter the code we sent you.')}], {code: ''});
    expect(screen.getByText('Enter the code we sent you.')).toBeTruthy();
  });
});

describe('SegmentedControl', () => {
  const options = [
    {label: 'Monthly', value: 'monthly'},
    {label: 'Yearly', value: 'yearly'},
  ];

  it('writes the chosen option value, labelled by its label', async () => {
    const {processor} = mount([{id: 'root', component: 'SegmentedControl', label: 'Billing period', options, value: {'@path': '/period'}}], {period: 'monthly'});
    expect(screen.getByRole('radiogroup', {name: 'Billing period'})).toBeTruthy();
    expect((screen.getByRole('radio', {name: 'Monthly'}) as HTMLInputElement).checked).toBe(true);
    await userEvent.click(screen.getByText('Yearly'));
    expect(modelValue(processor, '/period')).toBe('yearly');
  });

  it('keeps a hidden label as the accessible name, and shows no option chosen for an unknown value', () => {
    mount([{id: 'root', component: 'SegmentedControl', label: 'Ticket view', hideLabel: true, options, value: {'@path': '/period'}}], {period: 'weekly'});
    expect(screen.getByRole('radiogroup', {name: 'Ticket view'})).toBeTruthy();
    const label = screen.getByText('Ticket view');
    // Chakra's VisuallyHidden clips the label to a 1px box rather than removing it.
    expect(getComputedStyle(label).position).toBe('absolute');
    expect(getComputedStyle(label).width).toBe('1px');
    expect(screen.getAllByRole('radio').some(r => (r as HTMLInputElement).checked)).toBe(false);
  });

  it('shows the label by default', () => {
    mount([{id: 'root', component: 'SegmentedControl', label: 'Billing period', options, value: {'@path': '/period'}}], {period: 'monthly'});
    expect(getComputedStyle(screen.getByText('Billing period')).position).not.toBe('absolute');
  });

  it('requires a label', () => {
    expect(forms.apis.find(a => a.name === 'SegmentedControl')!.schema.safeParse({options, value: 'monthly'}).success).toBe(false);
  });

  it('writes the value first, then sends the action with the new value in its context', async () => {
    const {processor, actions} = mount(
      [{id: 'root', component: 'SegmentedControl', label: 'Billing period', options, value: {'@path': '/period'}, action: event('showPeriod', {period: {'@path': '/period'}})}],
      {period: 'monthly'},
    );
    const seen = valuesWhenSent(processor, '/period');
    await userEvent.click(screen.getByText('Yearly'));
    expect(seen).toEqual(['yearly']);
    expect(actions).toHaveLength(1);
    expect(actions[0]).toMatchObject({name: 'showPeriod', context: {period: 'yearly'}});
  });

  it('sends nothing without an action', async () => {
    const {processor, actions} = mount([{id: 'root', component: 'SegmentedControl', label: 'Billing period', options, value: {'@path': '/period'}}], {period: 'monthly'});
    await userEvent.click(screen.getByText('Yearly'));
    expect(modelValue(processor, '/period')).toBe('yearly');
    expect(actions).toHaveLength(0);
  });

  it('shows the message of a failing check', () => {
    mount([{id: 'root', component: 'SegmentedControl', label: 'Billing period', options, value: {'@path': '/period'}, checks: required('/period', 'Choose a period.')}], {period: ''});
    expect(screen.getByText('Choose a period.')).toBeTruthy();
  });
});

describe('RatingGroup', () => {
  it('shows five stars by default and writes the number chosen', async () => {
    const {processor} = mount([{id: 'root', component: 'RatingGroup', label: 'How was your support experience?', value: {'@path': '/rating'}}], {rating: 0});
    expect(screen.getByRole('radiogroup', {name: 'How was your support experience?'})).toBeTruthy();
    expect(screen.getAllByRole('radio')).toHaveLength(5);
    await userEvent.click(screen.getByRole('radio', {name: '4 stars'}));
    expect(modelValue(processor, '/rating')).toBe(4);
  });

  it('writes through the keyboard', async () => {
    const {processor} = mount([{id: 'root', component: 'RatingGroup', label: 'Rate it', value: {'@path': '/rating'}}], {rating: 2});
    act(() => screen.getByRole('radio', {name: '2 stars'}).focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(modelValue(processor, '/rating')).toBe(3);
  });

  it('clamps count to 1..10 and reads a non-number value as no rating', () => {
    const stars = (count: unknown) => {
      mountLax([{id: 'root', component: 'RatingGroup', label: 'Rate', count, value: 'lots'}]);
      const n = screen.getAllByRole('radio').length;
      const checked = screen.getAllByRole('radio').filter(r => r.getAttribute('aria-checked') === 'true').length;
      cleanup();
      return {n, checked};
    };
    expect(stars(0).n).toBe(1);
    expect(stars(30).n).toBe(10);
    expect(stars(3)).toEqual({n: 3, checked: 0});
  });

  it('shows the message of a failing check', () => {
    mount([{id: 'root', component: 'RatingGroup', label: 'Rate', value: {'@path': '/rating'}, checks: required('/comment', 'Add a comment too.')}], {rating: 3, comment: ''});
    expect(screen.getByText('Add a comment too.')).toBeTruthy();
  });
});

describe('TagsInput', () => {
  it('shows the bound entries and writes the list when one is added or removed', async () => {
    const {processor} = mount([{id: 'root', component: 'TagsInput', label: 'Labels', placeholder: 'Add a label', value: {'@path': '/labels'}}], {labels: ['billing']});
    expect(screen.getByText('billing')).toBeTruthy();
    const input = screen.getByLabelText('Labels');
    expect(input.getAttribute('placeholder')).toBe('Add a label');
    await userEvent.type(input, 'urgent{Enter}');
    expect(modelValue(processor, '/labels')).toEqual(['billing', 'urgent']);
    await userEvent.click(screen.getByRole('button', {name: 'Delete tag billing', hidden: true}));
    expect(modelValue(processor, '/labels')).toEqual(['urgent']);
  });

  // A TagsInput followed by another field, so focus has somewhere to go.
  const withNext = (tags: Record<string, unknown>) => [
    {id: 'root', component: 'Column', children: ['tags', 'next']},
    {id: 'tags', component: 'TagsInput', ...tags},
    {id: 'next', component: 'TextField', label: 'Note', value: {'@path': '/note'}},
  ];

  it('adds a typed entry that was not confirmed with Enter when focus moves on', async () => {
    const {processor} = mount(withNext({label: 'Labels', value: {'@path': '/labels'}}), {labels: ['billing']});
    await userEvent.type(screen.getByLabelText('Labels'), 'urgent');
    await userEvent.click(screen.getByLabelText('Note'));
    await waitFor(() => expect(modelValue(processor, '/labels')).toEqual(['billing', 'urgent']));
  });

  it('adds a pasted entry', async () => {
    const {processor} = mount([{id: 'root', component: 'TagsInput', label: 'Labels', value: {'@path': '/labels'}}], {labels: []});
    await userEvent.click(screen.getByLabelText('Labels'));
    await userEvent.paste('refund');
    await waitFor(() => expect(modelValue(processor, '/labels')).toEqual(['refund']));
  });

  it('does not add past max when focus moves on', async () => {
    const {processor} = mount(withNext({label: 'Emails', max: 1, value: {'@path': '/emails'}}), {emails: ['a@example.com']});
    await userEvent.type(screen.getByLabelText('Emails'), 'b@example.com');
    await userEvent.click(screen.getByLabelText('Note'));
    await act(async () => {});
    expect(modelValue(processor, '/emails')).toEqual(['a@example.com']);
  });

  it('stops adding at max', async () => {
    const {processor} = mount([{id: 'root', component: 'TagsInput', label: 'Emails', max: 2, value: {'@path': '/emails'}}], {emails: ['a@example.com']});
    const input = screen.getByLabelText('Emails');
    await userEvent.type(input, 'b@example.com{Enter}');
    await userEvent.type(input, 'c@example.com{Enter}');
    expect(modelValue(processor, '/emails')).toEqual(['a@example.com', 'b@example.com']);
  });

  it('shows numbers as text and skips objects and missing entries in a bound list', () => {
    mount([{id: 'root', component: 'TagsInput', label: 'Labels', value: {'@path': '/labels'}}], {labels: ['ok', 7, null, {x: 1}]});
    expect(screen.getByText('ok')).toBeTruthy();
    expect(screen.getByText('7')).toBeTruthy();
    expect(screen.queryByText('{"x":1}')).toBeNull();
  });

  it('starts empty when the bound value is not a list', () => {
    const {container} = mountLax([{id: 'root', component: 'TagsInput', label: 'Labels', value: 'billing'}]);
    expect(container.querySelectorAll('[data-part="item"]')).toHaveLength(0);
  });

  it('shows the message of a failing check', () => {
    mount([{id: 'root', component: 'TagsInput', label: 'Labels', value: {'@path': '/labels'}, checks: required('/labels', 'Add at least one label.')}], {labels: []});
    expect(screen.getByText('Add at least one label.')).toBeTruthy();
  });
});

describe('Fieldset', () => {
  const address = [
    {id: 'root', component: 'Fieldset', legend: 'Shipping address', helperText: 'Where we send the order.', children: ['street', 'city']},
    {id: 'street', component: 'TextField', label: 'Street', value: {'@path': '/street'}},
    {id: 'city', component: 'TextField', label: 'City', value: {'@path': '/city'}},
  ];

  it('groups its children under the legend, with the helper text', () => {
    const {container} = mount(address);
    expect(screen.getByText('Shipping address')).toBeTruthy();
    expect(screen.getByText('Where we send the order.')).toBeTruthy();
    const fieldset = container.querySelector('fieldset')!;
    expect(fieldset.contains(screen.getByLabelText('Street'))).toBe(true);
    expect(fieldset.contains(screen.getByLabelText('City'))).toBe(true);
    expect((screen.getByLabelText('Street') as HTMLInputElement).matches(':disabled')).toBe(false);
  });

  it('disables every input in it', () => {
    mount([{...address[0]!, disabled: true}, ...address.slice(1)]);
    expect((screen.getByLabelText('Street') as HTMLInputElement).matches(':disabled')).toBe(true);
    expect((screen.getByLabelText('City') as HTMLInputElement).matches(':disabled')).toBe(true);
  });

  it('renders templated children and no helper text when there is none', () => {
    mount(
      [
        {id: 'root', component: 'Fieldset', legend: 'Notifications', children: {path: '/channels', componentId: 'channel'}},
        {id: 'channel', component: 'Switch', label: {'@path': 'name'}, value: {'@path': 'on'}},
      ],
      {channels: [{name: 'Email', on: true}, {name: 'SMS', on: false}]},
    );
    expect((screen.getByLabelText('Email') as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText('SMS') as HTMLInputElement).checked).toBe(false);
    expect(document.querySelector('[data-part="helper-text"]')).toBeNull();
  });

  it('renders no children when children is not a list', () => {
    const {container} = mountLax([{id: 'root', component: 'Fieldset', legend: 'Empty', children: 'nope'}]);
    expect(container.querySelector('fieldset')).not.toBeNull();
  });
});

describe('formsUi', () => {
  it('has an implementation for every API and vice versa', () => {
    expect(formsUi.name).toBe(forms.name);
    expect(formsUi.implementations.map(i => i.name).sort()).toEqual(forms.apis.map(a => a.name).sort());
  });
});

describe('samples', () => {
  const dir = join(import.meta.dirname, '../samples');
  const files = readdirSync(dir).filter(f => f.endsWith('.json')).sort();
  it('has one sample file per component', () => {
    expect(files.map(f => f.replace(/\.json$/, ''))).toEqual(forms.apis.map(a => a.name).sort());
  });
  const cases = files.flatMap(f => (JSON.parse(readFileSync(join(dir, f), 'utf8')) as {title: string; messages: unknown[]}[]).map(s => [`${f} / ${s.title}`, s.messages] as const));
  it('has at least two samples per component', () => {
    for (const f of files) expect(cases.filter(([name]) => name.startsWith(`${f} /`)).length, f).toBeGreaterThanOrEqual(2);
  });
  it.each(cases)('%s renders', async (_n, messages) => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => renderMessages(messages, {catalog})).not.toThrow();
    await act(async () => {});
    expect(spy.mock.calls).toEqual([]);
    spy.mockRestore();
  });
});
