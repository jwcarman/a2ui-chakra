import {afterEach, describe, expect, it} from 'vitest';
import {cleanup, screen, waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type {Ref} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {Input} from '@chakra-ui/react';
import {CommonSchemas as C} from '@a2ui/web_core/v1_0';
import {InputShell, createChakraCatalog, useDisabled, useInputValue} from '../src/index';
import {defineChakraCatalog, defineInput} from '../src/catalog/index';
import type {A2uiComponent} from '../src/catalog/index';
import {checkRules, renderMessages, surface} from '../src/testing';
import {hostIn, hosting} from './chakra/form-host';

// An app's own input, built only from the package's exported building blocks (as an app's money or date field would
// be): it must look and behave like the catalog's own inputs. The control inside InputShell is a Chakra control: it
// reads the field InputShell sets up, which is how the label, invalid state and disabled state reach it.

afterEach(cleanup);

const CentsApi = defineInput(
  'Cents',
  C.DynamicNumber.describe('The amount in cents. Bind it, e.g. {"@path": "/order/total"}.'),
  {},
  'An amount of money, typed in dollars and stored in cents.',
);

const Cents = createComponentImplementation(CentsApi, ({props, accessibilityRef, validationErrorsRef}) => {
  const off = useDisabled(props.disabled);
  const {value, write} = useInputValue(props);
  const cents = typeof value === 'number' ? value : undefined;
  return (
    <InputShell {...props} accessibilityRef={accessibilityRef} validationErrorsRef={validationErrorsRef}>
      {ref => (
        <Input
          ref={ref as Ref<HTMLInputElement>}
          disabled={off}
          defaultValue={cents === undefined ? '' : (cents / 100).toFixed(2)}
          onChange={e => write(Math.round(Number(e.target.value) * 100))}
        />
      )}
    </InputShell>
  );
});

const ID = 'https://example.test/extension-input/v1';
const def = defineChakraCatalog({id: ID, extensions: [{name: 'money', apis: [CentsApi], instructions: ''}]});
const catalog = createChakraCatalog(def, [{name: 'money', implementations: [Cents]}]);
const mount = (
  components: A2uiComponent[],
  model: Record<string, unknown>,
  wrap?: NonNullable<Parameters<typeof renderMessages>[1]>['wrap'],
) => renderMessages(surface(components, model, ID), {catalog, wrap});
const modelValue = (processor: ReturnType<typeof mount>['processor'], path: string) =>
  processor.model.surfacesMap.get('s1')!.dataModel.get(path);

describe('an extension input built from the exported building blocks', () => {
  it('passes the catalog rules', () => {
    expect(checkRules([CentsApi])).toEqual([]);
  });

  it('shows its label and description, and is labelled by its label', () => {
    mount([{id: 'root', component: 'Cents', label: 'Total', description: 'Before tax', value: {'@path': '/total'}}], {
      total: 1250,
    });
    const field = screen.getByLabelText('Total') as HTMLInputElement;
    expect(field.value).toBe('12.50');
    expect(screen.getByText('Before tax')).toBeTruthy();
  });

  it('writes to its bound path, then sends its action with the new value', async () => {
    const {processor, actions} = mount(
      [
        {
          id: 'root',
          component: 'Cents',
          label: 'Total',
          value: {'@path': '/total'},
          action: {event: {name: 'changed', context: {total: {'@path': '/total'}}}},
        },
      ],
      {total: 0},
    );
    const field = screen.getByLabelText('Total');
    await userEvent.clear(field);
    await userEvent.type(field, '3.5');
    expect(modelValue(processor, '/total')).toBe(350);
    await waitFor(() => expect(actions.at(-1)).toMatchObject({name: 'changed', context: {total: 350}}));
  });

  it("shows a failing check's message in place of its description and marks the control invalid", () => {
    mount(
      [
        {
          id: 'root',
          component: 'Cents',
          label: 'Total',
          description: 'Before tax',
          value: {'@path': '/total'},
          '@checks': [{condition: {'@call': 'required', args: {value: {'@path': '/total'}}}, message: 'Enter a total'}],
        },
      ],
      {},
    );
    expect(screen.getByText('Enter a total')).toBeTruthy();
    expect(screen.queryByText('Before tax')).toBeNull();
    expect(screen.getByLabelText('Total').getAttribute('aria-invalid')).toBe('true');
  });

  it("is disabled inside a disabled Fieldset, as the catalog's inputs are", () => {
    mount(
      [
        {id: 'root', component: 'Fieldset', title: 'Payment', disabled: true, children: ['total']},
        {id: 'total', component: 'Cents', label: 'Total', value: {'@path': '/total'}},
      ],
      {total: 100},
    );
    expect((screen.getByLabelText('Total') as HTMLInputElement).disabled).toBe(true);
  });

  it('takes rules and errors from an A2uiFormProvider with nothing passed on', async () => {
    const h = hosting({'/total': {required: true}}, {'/total': 'Over the limit.'});
    mount([{id: 'root', component: 'Cents', label: 'Total', value: {'@path': '/total'}}], {total: 1250}, hostIn(h));
    const field = screen.getByLabelText(/Total/);
    expect(screen.getByText('Over the limit.')).toBeTruthy();
    expect(field.getAttribute('aria-required')).toBe('true');
    await userEvent.type(field, '0');
    await waitFor(() => expect(screen.queryByText('Over the limit.')).toBeNull());
    expect(h.cleared).toEqual(['/total']);
  });
});
