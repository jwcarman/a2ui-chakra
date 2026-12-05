// The basic catalog's inputs, rendered by the Chakra catalog's Button, TextField, NumberInput, Checkbox, RadioGroup,
// CheckboxGroup, Slider and DateTimeInput.
import {useState} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {
  ButtonApi,
  CheckBoxApi,
  ChoicePickerApi,
  DateTimeInputApi,
  SliderApi,
  TextFieldApi,
} from '@a2ui/web_core/catalogs/basic/v1';
import {Flex, Input} from '@chakra-ui/react';
import {one} from '../chakra/children';
import type {Kid} from '../chakra/children';
import {ButtonShell} from '../chakra/inputs/actions';
import {CheckboxGroupView, CheckboxView, RadioGroupView} from '../chakra/inputs/choices';
import {DateTimeInputView, NumberInputView, SliderView, TextFieldView} from '../chakra/inputs/fields';
import {optionsFrom, toStringList} from '../chakra/inputs/shared';
import {toText} from '../text';
import {passOn} from './pass';

// Maps rather than object lookups, so an unexpected string can never hit an inherited key.
const BUTTON_VARIANT = new Map<unknown, 'solid' | 'ghost'>([
  ['primary', 'solid'],
  ['borderless', 'ghost'],
]);
const TEXT_TYPE = new Map<unknown, 'multiline' | 'password'>([
  ['longText', 'multiline'],
  ['obscured', 'password'],
]);

/** The Chakra Button's shell with the basic Button's child inside. A failing check disables it. */
export const BasicButton = createComponentImplementation(ButtonApi, ({props, buildChild, accessibilityRef}) => (
  <ButtonShell
    variant={BUTTON_VARIANT.get(props.variant) ?? 'outline'}
    disabled={props.isValid === false}
    onClick={() => void props.action?.()}
    buttonRef={accessibilityRef}
  >
    {one(props.child as Kid, buildChild)}
  </ButtonShell>
));

/** A number field is a NumberInput, which writes numbers; the other variants are a TextField. */
export const BasicTextField = createComponentImplementation(TextFieldApi, ({props, ...rest}) => {
  const field = {
    label: props.label,
    value: props.value,
    setValue: props.setValue,
    placeholder: props.placeholder,
    isValid: props.isValid,
    validationErrors: props.validationErrors,
  };
  if (props.variant === 'number') return <NumberInputView {...passOn(rest)} props={field} />;
  return <TextFieldView {...passOn(rest)} props={{...field, type: TEXT_TYPE.get(props.variant) ?? 'text'}} />;
});

export const BasicCheckBox = createComponentImplementation(CheckBoxApi, ({props, ...rest}) => (
  <CheckboxView
    {...passOn(rest)}
    props={{
      label: props.label,
      value: props.value,
      setValue: props.setValue,
      isValid: props.isValid,
      validationErrors: props.validationErrors,
    }}
  />
));

/**
 * One choice is a RadioGroup, several a CheckboxGroup; chips are CheckboxGroup's chips, which pick one at a time when
 * the choices are mutually exclusive. The basic value is always a list. A filter box narrows the options shown; a
 * choice the filter hides stays chosen.
 */
export const BasicChoicePicker = createComponentImplementation(ChoicePickerApi, ({props, ...rest}) => {
  const [filter, setFilter] = useState('');
  const needle = filter.trim().toLowerCase();
  const options = optionsFrom(props.options).filter(o => !needle || o.label.toLowerCase().includes(needle));
  const shown = new Set(options.map(o => o.value));
  const selected = toStringList(props.value);
  const single = props.variant !== 'multipleSelection';
  const chips = props.displayStyle === 'chips';
  const common = {label: props.label, options, isValid: props.isValid, validationErrors: props.validationErrors};
  const picker =
    single && !chips ? (
      <RadioGroupView
        {...passOn(rest)}
        props={{
          ...common,
          value: selected[0] ?? '',
          setValue: (v: unknown) => props.setValue?.(v === '' ? [] : [toText(v)]),
        }}
      />
    ) : (
      <CheckboxGroupView
        {...passOn(rest)}
        props={{
          ...common,
          variant: chips ? 'chips' : 'list',
          value: selected,
          setValue: (next: unknown) => {
            const picked = toStringList(next);
            props.setValue?.(
              single ? picked.filter(v => !selected.includes(v)) : [...selected.filter(v => !shown.has(v)), ...picked],
            );
          },
        }}
      />
    );
  if (props.filterable !== true) return picker;
  return (
    <Flex direction="column" gap="2">
      <Input
        size="sm"
        placeholder="Filter…"
        aria-label={`Filter ${toText(props.label)}`.trim()}
        value={filter}
        onChange={e => setFilter(e.target.value)}
      />
      {picker}
    </Flex>
  );
});

/** `steps` divides the range into that many steps; the value shows beside the label. */
export const BasicSlider = createComponentImplementation(SliderApi, ({props, ...rest}) => {
  const min = props.min ?? 0;
  const step = props.steps ? (props.max - min) / props.steps : undefined;
  return (
    <SliderView
      {...passOn(rest)}
      props={{
        label: props.label,
        value: props.value,
        setValue: props.setValue,
        min,
        max: props.max,
        step,
        showValue: props.label != null,
        isValid: props.isValid,
        validationErrors: props.validationErrors,
      }}
    />
  );
});

/** A time-only input when only `enableTime` is set, a date and time when both are, otherwise a date. */
const kindOf = (enableDate: unknown, enableTime: unknown): 'date' | 'time' | 'datetime' => {
  if (!enableTime) return 'date';
  return enableDate ? 'datetime' : 'time';
};

export const BasicDateTimeInput = createComponentImplementation(DateTimeInputApi, ({props, ...rest}) => (
  <DateTimeInputView
    {...passOn(rest)}
    props={{
      label: props.label,
      value: props.value,
      setValue: props.setValue,
      type: kindOf(props.enableDate, props.enableTime),
      min: props.min,
      max: props.max,
      isValid: props.isValid,
      validationErrors: props.validationErrors,
    }}
  />
));
