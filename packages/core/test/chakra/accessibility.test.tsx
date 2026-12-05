import {afterEach, describe, expect, it} from 'vitest';
import {cleanup, screen} from '@testing-library/react';
import {defineChakraCatalog} from '../../src/catalog/index';
import type {A2uiComponent} from '../../src/catalog/index';
import {createChakraCatalog} from '../../src/create-catalog';
import './resize-observer';
import {renderMessages, surface} from '../../src/testing';
import {hostIn, hosting} from './form-host';

// `@accessibility` belongs on the control a user reaches, and an A2uiFormProvider's `required` shows the same way on every
// input, whatever shape its control has.

afterEach(cleanup);

const ID = 'https://example.test/chakra/accessibility/v1';
const catalog = createChakraCatalog(defineChakraCatalog({id: ID}));
const options = [
  {label: 'Red', value: 'red'},
  {label: 'Blue', value: 'blue'},
];
const mount = (component: A2uiComponent, required = false) =>
  renderMessages(surface([{label: 'Colour', value: {'@path': '/v'}, ...component, id: 'root'}], {}, ID), {
    catalog,
    ...(required ? {wrap: hostIn(hosting({'/v': {required: true}}))} : {}),
  });

describe('@accessibility on a composite control', () => {
  it.each([
    ['Slider', {min: 0, max: 10}, 'slider'],
    ['RadioGroup', {options}, 'radiogroup'],
    ['CheckboxGroup', {options}, 'group'],
    ['CheckboxGroup', {options, variant: 'chips'}, 'group'],
    ['Select', {options}, 'combobox'],
    ['MultiSelect', {options}, 'combobox'],
  ])('%s names the control the user reaches', (component, extra, role) => {
    mount({id: 'root', component, ...extra, '@accessibility': {label: 'Favourite colour'}} as A2uiComponent);
    // Without a ref to attach to, the label falls back to the a2ui host element, which is not the control. jsdom keeps a
    // slider's thumb hidden until it is measured, so the control's own attributes are read rather than its computed name.
    // The innermost match: a field's own wrapper is a group too.
    const control = screen
      .getAllByRole(role, {hidden: true})
      .filter(e => !e.tagName.toLowerCase().startsWith('a2ui-'))
      .at(-1);
    expect(control?.getAttribute('aria-label')).toBe('Favourite colour');
    // A non-empty aria-labelledby would win over the label.
    expect(control?.getAttribute('aria-labelledby') || null).toBeNull();
  });
});

describe('required from an A2uiFormProvider', () => {
  it.each(['Checkbox', 'Switch', 'TagsInput'])(
    'shows the indicator on a %s, whose label sits inside its control',
    component => {
      mount({id: 'root', component} as A2uiComponent, true);
      expect(document.querySelector('.chakra-field__requiredIndicator')).not.toBeNull();
    },
  );

  it('marks a CheckboxGroup required as a whole, not each of its boxes', () => {
    mount({id: 'root', component: 'CheckboxGroup', options} as A2uiComponent, true);
    expect(document.querySelector('.chakra-field__requiredIndicator')).not.toBeNull();
    for (const box of screen.getAllByRole('checkbox'))
      expect((box as HTMLInputElement).required, box.outerHTML).toBe(false);
  });

  it('marks a RadioGroup required with aria-required on the group', () => {
    mount({id: 'root', component: 'RadioGroup', options} as A2uiComponent, true);
    expect(screen.getByRole('radiogroup').getAttribute('aria-required')).toBe('true');
  });
});
