import type {ReactNode} from 'react';
import {afterEach, describe, expect, it} from 'vitest';
import {act, cleanup, screen, waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {defineChakraCatalog} from '../../src/catalog/index';
import type {A2uiComponent} from '../../src/catalog/index';
import {createChakraCatalog} from '../../src/create-catalog';
import './resize-observer';
import {renderMessages, surface} from '../../src/testing';
import {hostIn, hosting} from './form-host';

afterEach(cleanup);

const ID = 'https://example.test/chakra/money/v1';
const catalog = createChakraCatalog(defineChakraCatalog({id: ID}));

type Options = {
  props?: Record<string, unknown>;
  theme?: Record<string, unknown>;
  wrap?: (surfaces: ReactNode) => ReactNode;
};

/** A MoneyInput labelled "Price" bound to /v, in en-US unless the theme says otherwise. */
const money = (model: unknown, {props = {}, theme = {}, wrap}: Options = {}) =>
  renderMessages(
    surface([{id: 'root', component: 'MoneyInput', label: 'Price', value: {'@path': '/v'}, ...props}], {v: model}, ID),
    {
      catalog,
      theme: {locale: 'en-US', ...theme},
      ...(wrap ? {wrap} : {}),
    },
  );

type Processor = ReturnType<typeof renderMessages>['processor'];

/** The value at `path`; the data model drops a path set to null, so a missing value reads as null. */
const modelValue = (processor: Processor, path = '/v'): unknown =>
  processor.model.surfacesMap.get('s1')?.dataModel.get(path) ?? null;

const setModel = (processor: Processor, value: unknown) =>
  act(() => {
    processor.processMessages([{version: '1.0', updateDataModel: {surfaceId: 's1', path: '/v', value}}]);
  });

// A required field's label ends with its indicator.
const field = () => screen.getByLabelText(/^Price/) as HTMLInputElement;
const leave = async () => {
  await userEvent.tab();
};
const retype = async (text: string) => {
  await userEvent.clear(field());
  await userEvent.type(field(), text);
};

/** Which side of the input the currency symbol sits on. */
const sideOf = (symbol: string): 'before' | 'after' =>
  // DOCUMENT_POSITION_FOLLOWING: the input comes after the symbol.
  (screen.getByText(symbol).compareDocumentPosition(field()) & Node.DOCUMENT_POSITION_FOLLOWING) === 0
    ? 'after'
    : 'before';

describe('MoneyInput', () => {
  it('shows a bound amount with its symbol before it, writes what is typed, and reformats on blur', async () => {
    const {processor} = money({minorUnits: 15000, currency: 'USD'});
    expect(field().value).toBe('150.00');
    expect(sideOf('$')).toBe('before');
    expect(field().getAttribute('inputmode')).toBe('decimal');
    await retype('150.5');
    expect(modelValue(processor)).toEqual({minorUnits: 15050, currency: 'USD'});
    expect(field().value).toBe('150.5');
    await leave();
    expect(field().value).toBe('150.50');
  });

  it("uses the bound value's currency over the currency prop, the prop with no value, and the provider's with neither", async () => {
    const first = money({minorUnits: 100, currency: 'EUR'}, {props: {currency: 'GBP'}});
    expect(screen.getByText('€')).toBeDefined();
    await retype('2');
    expect(modelValue(first.processor)).toEqual({minorUnits: 200, currency: 'EUR'});
    cleanup();
    const second = money(null, {props: {currency: 'GBP'}});
    expect(screen.getByText('£')).toBeDefined();
    await userEvent.type(field(), '2');
    expect(modelValue(second.processor)).toEqual({minorUnits: 200, currency: 'GBP'});
    cleanup();
    const third = money(null, {theme: {currency: 'JPY'}});
    expect(screen.getByText('¥')).toBeDefined();
    await userEvent.type(field(), '2');
    expect(modelValue(third.processor)).toEqual({minorUnits: 2, currency: 'JPY'});
  });

  it('writes null when cleared, and remembers the currency for what is typed next', async () => {
    const {processor} = money({minorUnits: 500, currency: 'EUR'});
    await userEvent.clear(field());
    expect(modelValue(processor)).toBeNull();
    await userEvent.type(field(), '12');
    expect(modelValue(processor)).toEqual({minorUnits: 1200, currency: 'EUR'});
  });

  it("writes null for text that is not an amount and shows the amount message once left, ahead of the host's validate", async () => {
    const h = hosting({'/v': {required: true, validate: v => (v == null ? 'Must not be empty' : undefined)}});
    const {processor} = money({minorUnits: 100, currency: 'USD'}, {wrap: hostIn(h)});
    await retype('abc');
    expect(modelValue(processor)).toBeNull();
    expect(screen.queryByText('Must be an amount')).toBeNull();
    await leave();
    expect(screen.getByText('Must be an amount')).toBeDefined();
    expect(screen.queryByText('Must not be empty')).toBeNull();
    expect(field().value).toBe('abc');
  });

  it("shows the host's error ahead of the amount message", async () => {
    money(null, {wrap: hostIn(hosting({}, {'/v': 'Too dear.'}))});
    expect(screen.getByText('Too dear.')).toBeDefined();
    // "abc" is not an amount, so it writes null over null: nothing is sent, and the host's error stays.
    await userEvent.type(field(), 'abc');
    await leave();
    expect(screen.getByText('Too dear.')).toBeDefined();
    expect(screen.queryByText('Must be an amount')).toBeNull();
  });

  it('shows the decimal places message, and the whole amount message for a currency without minor units', async () => {
    const {processor} = money(null);
    await userEvent.type(field(), '150.555');
    await leave();
    expect(screen.getByText('Must have at most 2 decimal places')).toBeDefined();
    expect(modelValue(processor)).toBeNull();
    cleanup();
    money(null, {props: {currency: 'JPY'}});
    await userEvent.type(field(), '150.5');
    await leave();
    expect(screen.getByText('Must be a whole amount')).toBeDefined();
  });

  it('shows the min and max messages, the amounts written as money', async () => {
    money(null, {props: {min: 0}});
    await userEvent.type(field(), '-5');
    await leave();
    expect(screen.getByText('Must not be negative')).toBeDefined();
    cleanup();
    money(null, {props: {min: 1000}});
    await userEvent.type(field(), '5');
    await leave();
    expect(screen.getByText('Must be at least $10.00')).toBeDefined();
    cleanup();
    const {processor} = money(null, {props: {max: 100000}});
    await userEvent.type(field(), '2000');
    await leave();
    expect(screen.getByText('Must be at most $1,000.00')).toBeDefined();
    expect(modelValue(processor)).toEqual({minorUnits: 200000, currency: 'USD'});
  });

  it("reads and writes the locale's marks, with the symbol on the locale's side", async () => {
    const {processor} = money({minorUnits: 0, currency: 'EUR'}, {theme: {locale: 'de-DE'}});
    expect(sideOf('€')).toBe('after');
    await retype('1.234,56');
    expect(modelValue(processor)).toEqual({minorUnits: 123456, currency: 'EUR'});
    await leave();
    expect(field().value).toBe('1.234,56');
  });

  it('replaces a half-typed amount with a new value from the data model', async () => {
    const {processor} = money(null);
    await userEvent.type(field(), '150.');
    expect(modelValue(processor)).toEqual({minorUnits: 15000, currency: 'USD'});
    setModel(processor, {minorUnits: 9900, currency: 'USD'});
    await waitFor(() => expect(field().value).toBe('99.00'));
  });

  it("takes the data model's values in turn, even one equal to what it wrote before", async () => {
    const {processor} = money(null);
    await userEvent.type(field(), '1.5');
    setModel(processor, {minorUnits: 200, currency: 'USD'});
    await waitFor(() => expect(field().value).toBe('2.00'));
    setModel(processor, {minorUnits: 150, currency: 'USD'});
    await waitFor(() => expect(field().value).toBe('1.50'));
  });

  it('never reads a bound value that is not money as an amount, without throwing', async () => {
    expect(() => money({minorUnits: 1, currency: 'ZZ'})).not.toThrow();
    for (const bad of [{minorUnits: 15050, currency: 'usd'}, {minorUnits: 1.5, currency: 'USD'}, 15050]) {
      cleanup();
      const {processor} = money(bad);
      // Its own text, not its minor units read as major ones ("15050" for $150.50).
      expect(field().value).toBe(JSON.stringify(bad));
      field().focus();
      await leave();
      expect(screen.getByText('Must be an amount')).toBeDefined();
      expect(field().value).toBe(JSON.stringify(bad));
      expect(modelValue(processor)).toEqual(bad);
    }
  });

  it('holds its Form while the bound value is not money, until an amount is typed', async () => {
    const components: A2uiComponent[] = [
      {id: 'root', component: 'Form', submit: 'save', child: 'price', actions: ['save']},
      {id: 'price', component: 'MoneyInput', label: 'Price', value: {'@path': '/v'}},
      {id: 'save', component: 'Button', label: 'Save', action: {event: {name: 'save', context: {v: {'@path': '/v'}}}}},
    ];
    const {actions} = renderMessages(surface(components, {v: {minorUnits: 15050, currency: 'usd'}}, ID), {
      catalog,
      theme: {locale: 'en-US'},
    });
    await userEvent.click(screen.getByRole('button', {name: 'Save'}));
    await act(async () => {});
    expect(actions).toHaveLength(0);
    expect(screen.getByText('Must be an amount')).toBeDefined();
    expect(document.activeElement).toBe(field());
    await retype('150.50');
    await userEvent.click(screen.getByRole('button', {name: 'Save'}));
    await waitFor(() => expect(actions).toHaveLength(1));
    expect(actions[0]).toMatchObject({context: {v: {minorUnits: 15050, currency: 'USD'}}});
  });

  it("takes the provider's amount message", async () => {
    money(null, {theme: {messages: {amount: 'Enter an amount'}}});
    await userEvent.type(field(), 'abc');
    await leave();
    expect(screen.getByText('Enter an amount')).toBeDefined();
    expect(screen.queryByText('Must be an amount')).toBeNull();
  });

  it('is marked required by the form host, and its host error clears when edited', async () => {
    const h = hosting({'/v': {required: true}}, {'/v': 'Too dear.'});
    money(null, {wrap: hostIn(h)});
    expect(field().getAttribute('aria-required')).toBe('true');
    expect(screen.getByText('Too dear.')).toBeDefined();
    await userEvent.type(field(), '5');
    await waitFor(() => expect(screen.queryByText('Too dear.')).toBeNull());
    expect(h.cleared).toContain('/v');
  });

  it('sends nothing on Enter in a Form while the text is not an amount', async () => {
    const components: A2uiComponent[] = [
      {id: 'root', component: 'Form', submit: 'save', child: 'price', actions: ['save']},
      {id: 'price', component: 'MoneyInput', label: 'Price', value: {'@path': '/v'}},
      {id: 'save', component: 'Button', label: 'Save', action: {event: {name: 'save', context: {v: {'@path': '/v'}}}}},
    ];
    const {actions} = renderMessages(surface(components, {v: null}, ID), {catalog, theme: {locale: 'en-US'}});
    await userEvent.type(field(), 'abc{Enter}');
    await act(async () => {});
    expect(actions).toHaveLength(0);
    expect(screen.getByText('Must be an amount')).toBeDefined();
    await retype('12{Enter}');
    await waitFor(() => expect(actions).toHaveLength(1));
    expect(actions[0]).toMatchObject({name: 'save', context: {v: {minorUnits: 1200, currency: 'USD'}}});
  });
});
