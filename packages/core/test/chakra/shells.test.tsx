import {afterEach, describe, expect, it} from 'vitest';
import {cleanup, render, screen, waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {createComponentImplementation} from '@a2ui/react';
import {CommonSchemas as C} from '@a2ui/web_core/v1_0';
import {Input} from '@chakra-ui/react';
import {A2uiChakraProvider} from '../../src/provider';
import {createChakraCatalog} from '../../src/create-catalog';
import {renderMessages, surface} from '../../src/testing';
import {ALL_FAMILIES, defineChakraCatalog, defineInput} from '../../src/catalog/index';
import {ContainerShell, InputShell, readList, paletteFor, useInputValue} from '../../src/chakra/index';
import type {A2uiComponent} from '../../src/catalog/index';
import {hostIn, hosting} from './form-host';
import {probeExtension, probeImplementations} from './probe-input';

afterEach(cleanup);

const mount = (node: React.ReactNode) => render(<A2uiChakraProvider>{node}</A2uiChakraProvider>);

describe('InputShell', () => {
  it('shows the label and the description', () => {
    mount(
      <InputShell label="Email" description="We never share it.">
        <Input />
      </InputShell>,
    );
    expect(screen.getByLabelText('Email')).toBeTruthy();
    expect(screen.getByText('We never share it.')).toBeTruthy();
  });

  it('shows the first error instead of the description, and marks the control invalid', () => {
    mount(
      <InputShell
        label="Email"
        description="We never share it."
        isValid={false}
        validationErrors={['Required', 'Too short']}
      >
        <Input />
      </InputShell>,
    );
    expect(screen.getByText('Required')).toBeTruthy();
    expect(screen.queryByText('Too short')).toBeNull();
    expect(screen.queryByText('We never share it.')).toBeNull();
    expect(screen.getByLabelText('Email').getAttribute('aria-invalid')).toBe('true');
  });
});

describe('InputShell built-in and parse errors', () => {
  const ID = 'https://example.test/probe-errors';
  const def = defineChakraCatalog({id: ID, extensions: [probeExtension]});
  const catalog = createChakraCatalog(def, [probeImplementations]);
  const probe = (extra: Record<string, unknown> = {}): A2uiComponent => ({
    id: 'field',
    component: 'Probe',
    label: 'Phone',
    description: 'Mobile',
    value: {'@path': '/v'},
    ...extra,
  });
  const show = (
    components: A2uiComponent[],
    model: Record<string, unknown>,
    wrap?: (s: React.ReactNode) => React.ReactNode,
  ) => renderMessages(surface(components, model, ID), {catalog, wrap});
  const leave = async () => {
    await userEvent.click(screen.getByLabelText(/Phone/));
    await userEvent.tab();
  };
  const failing = [{condition: {'@call': 'required', args: {value: {'@path': '/missing'}}}, message: 'Check says no'}];

  it('shows a built-in error once the field is left, not before, and blocks nothing outside a Form', async () => {
    const {actions} = show(
      [
        {id: 'root', component: 'Column', children: ['field', 'save']},
        probe({problem: 'Must have its area code'}),
        {id: 'save', component: 'Button', label: 'Save', action: {event: {name: 'save'}}},
      ],
      {v: '555'},
    );
    expect(screen.queryByText('Must have its area code')).toBeNull();
    expect(screen.getByText('Mobile')).toBeTruthy();
    await leave();
    expect(screen.getByText('Must have its area code')).toBeTruthy();
    expect(screen.getByLabelText(/Phone/).getAttribute('aria-invalid')).toBe('true');
    await userEvent.click(screen.getByRole('button', {name: 'Save'}));
    await waitFor(() => expect(actions).toHaveLength(1));
  });

  it('shows a parse error once the field is left, and marks the control invalid', async () => {
    show([{...probe({unparsed: 'Must be an amount'}), id: 'root'}], {v: 'abc'});
    expect(screen.queryByText('Must be an amount')).toBeNull();
    await leave();
    expect(screen.getByText('Must be an amount')).toBeTruthy();
    expect(screen.getByLabelText(/Phone/).getAttribute('aria-invalid')).toBe('true');
  });

  // Every message is set up; each case drops the ones ahead of the one expected.
  const cases: [
    string,
    {hostError?: boolean; validate?: boolean; problem?: boolean; unparsed?: boolean; checks?: boolean},
    string,
  ][] = [
    [
      'host error beats host validate, built-in and @checks',
      {hostError: true, validate: true, problem: true, checks: true},
      'Host says no',
    ],
    ['host validate beats built-in and @checks', {validate: true, problem: true, checks: true}, 'Validate says no'],
    ['built-in beats @checks', {problem: true, checks: true}, 'Built-in says no'],
    ['@checks last', {checks: true}, 'Check says no'],
    ['host error beats parse error', {hostError: true, unparsed: true, validate: true}, 'Host says no'],
    ['parse error beats host validate and built-in', {unparsed: true, validate: true, problem: true}, 'Parse says no'],
  ];

  it.each(cases)('ranks messages: %s', async (_, set, expected) => {
    const h = hosting(
      set.validate ? {'/v': {validate: () => 'Validate says no'}} : {},
      set.hostError ? {'/v': 'Host says no'} : {},
    );
    show(
      [
        {
          ...probe({
            ...(set.problem ? {problem: 'Built-in says no'} : {}),
            ...(set.unparsed ? {unparsed: 'Parse says no'} : {}),
            ...(set.checks ? {'@checks': failing} : {}),
          }),
          id: 'root',
        },
      ],
      {v: 'x'},
      hostIn(h),
    );
    await leave();
    expect(screen.getByText(expected)).toBeTruthy();
    for (const other of [
      'Host says no',
      'Validate says no',
      'Built-in says no',
      'Parse says no',
      'Check says no',
    ].filter(m => m !== expected)) {
      expect(screen.queryByText(other)).toBeNull();
    }
  });
});

describe('useInputValue', () => {
  const ProbeApi = defineInput('Probe', C.DynamicString.describe('The text.'), {}, 'A probe input.');
  const Probe = createComponentImplementation(ProbeApi, ({props}) => {
    const {value, write} = useInputValue(props);
    return (
      <button type="button" onClick={() => write('next')}>
        {String(value)}
      </button>
    );
  });
  const def = defineChakraCatalog({
    id: 'https://example.test/probe',
    excludeFamilies: ALL_FAMILIES,
    extensions: [{name: 'probe', apis: [ProbeApi]}],
  });
  const catalog = createChakraCatalog(def, [{name: 'probe', implementations: [Probe]}]);

  it('writes the bound value before the action leaves', async () => {
    const {processor, actions} = renderMessages(
      surface(
        [
          {
            id: 'root',
            component: 'Probe',
            label: 'L',
            value: {'@path': '/v'},
            action: {event: {name: 'changed', context: {v: {'@path': '/v'}}}},
          },
        ],
        {v: 'old'},
        def.id,
      ),
      {catalog},
    );
    const s = processor.model.surfacesMap.get('s1');
    if (!s) throw new Error('surface s1 missing');
    const seen: unknown[] = [];
    s.onAction.subscribe(() => {
      seen.push(s.dataModel.get('/v'));
    });
    await userEvent.click(screen.getByRole('button'));
    expect(seen).toEqual(['next']);
    expect(actions[0]).toMatchObject({name: 'changed', context: {v: 'next'}});
  });

  it('writes without an action', async () => {
    const {processor, actions} = renderMessages(
      surface([{id: 'root', component: 'Probe', label: 'L', value: {'@path': '/v'}}], {v: 'old'}, def.id),
      {catalog},
    );
    await userEvent.click(screen.getByRole('button'));
    expect(processor.model.surfacesMap.get('s1')?.dataModel.get('/v')).toBe('next');
    expect(actions).toHaveLength(0);
  });
});

describe('createChakraCatalog with a Chakra definition', () => {
  it('has no basic components and throws when an extension has no implementation', () => {
    const ProbeApi = defineInput('Probe', C.DynamicString.describe('The text.'), {}, 'A probe input.');
    const def = defineChakraCatalog({
      id: 'https://example.test/p2',
      excludeFamilies: ALL_FAMILIES,
      extensions: [{name: 'probe', apis: [ProbeApi]}],
    });
    expect(() => createChakraCatalog(def, [])).toThrow('No implementation for "Probe" (collection "probe")');
    expect([
      ...createChakraCatalog(
        defineChakraCatalog({id: 'https://example.test/p3', excludeFamilies: ALL_FAMILIES}),
      ).components.keys(),
    ]).toEqual([]);
  });
});

describe('readList', () => {
  const isItem = (v: unknown): v is {label: string} =>
    typeof v === 'object' && v !== null && typeof (v as {label?: unknown}).label === 'string';
  it('skips malformed entries', () => {
    expect(readList([1, null, {label: 'ok'}], isItem)).toEqual([{label: 'ok'}]);
  });
  it('returns an empty list for a non-array', () => {
    expect(readList('nope', isItem)).toEqual([]);
    expect(readList(undefined, isItem)).toEqual([]);
  });
});

describe('paletteFor', () => {
  it('maps tones to Chakra palettes', () => {
    expect(['neutral', 'info', 'success', 'warning', 'error'].map(paletteFor)).toEqual([
      'gray',
      'blue',
      'green',
      'orange',
      'red',
    ]);
  });
  it('falls back to gray', () => {
    expect(paletteFor('loud')).toBe('gray');
    expect(paletteFor()).toBe('gray');
  });
});

describe('ContainerShell', () => {
  const noChild = () => null;
  const buildChild = (id: string) => <button type="button">{id}</button>;

  it('shows the title, description, content and the action buttons in the footer', () => {
    mount(
      <ContainerShell title="Order 42" description="Placed today" actions={['ok', 'cancel']} buildChild={buildChild}>
        <p>Body</p>
      </ContainerShell>,
    );
    expect(screen.getByRole('heading', {name: 'Order 42'})).toBeTruthy();
    expect(screen.getByText('Placed today')).toBeTruthy();
    expect(screen.getByText('Body')).toBeTruthy();
    expect(screen.getByRole('button', {name: 'ok'})).toBeTruthy();
    expect(screen.getByRole('button', {name: 'cancel'})).toBeTruthy();
  });

  it('omits the header when there is no title or description, and the footer when there are no actions', () => {
    mount(
      <ContainerShell buildChild={noChild}>
        <p>Body</p>
      </ContainerShell>,
    );
    expect(screen.queryByRole('heading')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('Body')).toBeTruthy();
  });

  it('shows a description alone', () => {
    mount(
      <ContainerShell description="Only a note" buildChild={noChild}>
        <p>Body</p>
      </ContainerShell>,
    );
    expect(screen.getByText('Only a note')).toBeTruthy();
    expect(screen.queryByRole('heading')).toBeNull();
  });
});
