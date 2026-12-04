import {createComponentImplementation} from '@a2ui/react';
import {Field, NativeSelect} from '@chakra-ui/react';
import {toText} from '@jwcarman/a2ui-chakra';
import {SelectApi} from './catalog/apis';
import {InputField} from './field';
import {optionalText, optionsFrom} from './shared';

/** One choice from a long list, as a native dropdown. Writes the chosen option's value. */
export const ChakraSelect = createComponentImplementation(SelectApi, ({props, accessibilityRef, validationErrorsRef}) => {
  const options = optionsFrom(props.options);
  const value = toText(props.value);
  const placeholder = optionalText(props.placeholder);
  // Without a matching option the browser would show the first one as chosen while nothing is in the data model.
  const blank = placeholder !== undefined || !options.some(o => o.value === value);
  return (
    <InputField isValid={props.isValid} validationErrors={props.validationErrors} validationErrorsRef={validationErrorsRef}>
      <Field.Label>{props.label}</Field.Label>
      <NativeSelect.Root>
        <NativeSelect.Field ref={accessibilityRef} value={value} onChange={e => props.setValue?.(e.currentTarget.value)}>
          {blank ? <option value="">{placeholder ?? ''}</option> : null}
          {options.map(o => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </NativeSelect.Field>
        <NativeSelect.Indicator />
      </NativeSelect.Root>
    </InputField>
  );
});
