import {afterEach, describe, expect, it} from 'vitest';
import {cleanup, screen, waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {defineChakraCatalog} from '../../src/catalog/index';
import type {A2uiComponent} from '../../src/catalog/index';
import {createBasicCatalog, createChakraCatalog} from '../../src/create-catalog';
import {renderMessages, surface} from '../../src/testing';
import {BASIC_CATALOG_ID} from '../../src/catalog/define';
import {hostIn, hosting} from './form-host';
import type {Hosting} from './form-host';

// A A2uiFormProvider lets an app outside the surface (a form library, a contract) supply each field's rules and its current
// error, keyed by the absolute data-model path the field is bound to.

afterEach(cleanup);

const ID = 'https://example.test/chakra/form-provider/v1';
const catalog = createChakraCatalog(defineChakraCatalog({id: ID}));
const mount = (components: A2uiComponent[], model: Record<string, unknown>, h?: Hosting) =>
  renderMessages(surface(components, model, ID), {catalog, ...(h ? {wrap: hostIn(h)} : {})});
const field = (extra: Record<string, unknown> = {}): A2uiComponent[] => [
  {
    id: 'root',
    component: 'TextField',
    label: 'Title',
    value: {'@path': '/title'},
    description: 'Short and clear.',
    ...extra,
  },
];
const notEmpty = (message: string) => [{condition: {'@call': 'required', args: {value: {'@path': '/title'}}}, message}];

describe('without an A2uiFormProvider', () => {
  it('a field behaves as before', () => {
    mount(field(), {title: ''});
    expect(screen.getByText('Short and clear.')).toBeTruthy();
    expect(screen.getByLabelText('Title').getAttribute('aria-invalid')).toBeNull();
  });
});

describe('the bound path', () => {
  it('is resolved against a templated row, so each row asks about its own item', () => {
    const h = hosting({}, {'/items/1/qty': 'Too many.'});
    mount(
      [
        {id: 'root', component: 'Column', children: {componentId: 'row', path: '/items'}},
        {id: 'row', component: 'TextField', label: 'Qty', value: {'@path': 'qty'}},
      ],
      {items: [{qty: '1'}, {qty: '99'}]},
      h,
    );
    expect(h.asked).toEqual(expect.arrayContaining(['/items/0/qty', '/items/1/qty']));
    const rows = screen.getAllByLabelText('Qty');
    expect(rows.map(r => r.getAttribute('aria-invalid'))).toEqual([null, 'true']);
    expect(screen.getAllByText('Too many.')).toHaveLength(1);
  });

  it('is not asked about when the value is a literal', () => {
    const h = hosting();
    mount([{id: 'root', component: 'TextField', label: 'Title', value: 'fixed'}], {}, h);
    expect(h.asked).toEqual([]);
  });

  it('works for a basic-catalog TextField rendered through the adapter', () => {
    const h = hosting({}, {'/name': 'Already used.'});
    renderMessages(
      surface(
        [{id: 'root', component: 'TextField', label: 'Name', value: {'@path': '/name'}}],
        {name: 'x'},
        BASIC_CATALOG_ID,
      ),
      {
        catalog: createBasicCatalog(),
        wrap: hostIn(h),
      },
    );
    expect(screen.getByText('Already used.')).toBeTruthy();
  });
});

describe('the outside error', () => {
  it('replaces the description and marks the control invalid', () => {
    mount(field(), {title: 'x'}, hosting({}, {'/title': 'Taken already.'}));
    expect(screen.getByText('Taken already.')).toBeTruthy();
    expect(screen.queryByText('Short and clear.')).toBeNull();
    expect(screen.getByLabelText('Title').getAttribute('aria-invalid')).toBe('true');
  });

  it('stays until the user edits the field, and the edit clears it', async () => {
    const h = hosting({}, {'/title': 'Taken already.'});
    mount(field(), {title: 'x'}, h);
    expect(h.cleared).toEqual([]);
    await userEvent.type(screen.getByLabelText('Title'), 'y');
    await waitFor(() => expect(screen.queryByText('Taken already.')).toBeNull());
    expect(h.cleared).toEqual(['/title']);
    expect(screen.getByText('Short and clear.')).toBeTruthy();
  });

  it('is not cleared by an edit when the field has no error', async () => {
    const h = hosting();
    mount(field(), {title: ''}, h);
    await userEvent.type(screen.getByLabelText('Title'), 'y');
    expect(h.cleared).toEqual([]);
  });
});

describe('validate', () => {
  const tooShort = {
    '/title': {validate: (v: unknown) => (typeof v === 'string' && v.length < 3 ? 'At least 3 letters.' : undefined)},
  };

  it('says nothing until the field has been touched (left once)', async () => {
    mount(field(), {title: 'a'}, hosting(tooShort));
    expect(screen.queryByText('At least 3 letters.')).toBeNull();
    await userEvent.click(screen.getByLabelText('Title'));
    expect(screen.queryByText('At least 3 letters.')).toBeNull();
    await userEvent.tab();
    expect(screen.getByText('At least 3 letters.')).toBeTruthy();
    expect(screen.getByLabelText('Title').getAttribute('aria-invalid')).toBe('true');
  });

  it('follows the value once touched', async () => {
    mount(field(), {title: 'a'}, hosting(tooShort));
    await userEvent.click(screen.getByLabelText('Title'));
    await userEvent.tab();
    await userEvent.type(screen.getByLabelText('Title'), 'bc');
    await waitFor(() => expect(screen.queryByText('At least 3 letters.')).toBeNull());
    expect(screen.getByText('Short and clear.')).toBeTruthy();
  });

  it('gives way to the outside error, and wins over a failing check', async () => {
    mount(field({'@checks': notEmpty('Fill this in.')}), {title: ''}, hosting(tooShort, {'/title': 'Taken already.'}));
    expect(screen.getByText('Taken already.')).toBeTruthy();
    await userEvent.click(screen.getByLabelText('Title'));
    await userEvent.tab();
    expect(screen.getByText('Taken already.')).toBeTruthy();
    cleanup();
    mount(field({'@checks': notEmpty('Fill this in.')}), {title: ''}, hosting(tooShort));
    await userEvent.click(screen.getByLabelText('Title'));
    await userEvent.tab();
    expect(screen.getByText('At least 3 letters.')).toBeTruthy();
    expect(screen.queryByText('Fill this in.')).toBeNull();
  });

  it('leaves a failing check showing when it passes', async () => {
    mount(field({'@checks': notEmpty('Fill this in.')}), {title: ''}, hosting({'/title': {validate: () => undefined}}));
    await userEvent.click(screen.getByLabelText('Title'));
    await userEvent.tab();
    expect(screen.getByText('Fill this in.')).toBeTruthy();
  });
});

describe('required', () => {
  it("marks the field required: Chakra's indicator on the label, and aria-required on the control", () => {
    mount(field(), {title: ''}, hosting({'/title': {required: true}}));
    const input = screen.getByRole('textbox', {name: /Title/});
    expect(input.getAttribute('aria-required')).toBe('true');
    expect(document.querySelector('.chakra-field__requiredIndicator')).not.toBeNull();
  });

  it('marks nothing when the rules do not require it', () => {
    mount(field(), {title: ''}, hosting({'/title': {}}));
    expect(screen.getByLabelText('Title').getAttribute('aria-required')).toBeNull();
    expect(document.querySelector('.chakra-field__requiredIndicator')).toBeNull();
  });
});

describe('maxLength', () => {
  it('caps a TextField, single-line or multiline', () => {
    mount(field(), {title: ''}, hosting({'/title': {maxLength: 5}}));
    expect(screen.getByLabelText('Title').getAttribute('maxlength')).toBe('5');
    cleanup();
    mount(field({type: 'multiline'}), {title: ''}, hosting({'/title': {maxLength: 5}}));
    expect(screen.getByLabelText('Title').getAttribute('maxlength')).toBe('5');
  });
});
