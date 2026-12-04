import {useState} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {Field, NumberInput} from '@chakra-ui/react';
import {NumberInputApi} from './catalog/apis';
import {InputField} from './field';
import {toNumber} from './shared';

const asText = (n: number | undefined): string => (n === undefined ? '' : n.toString());

/** An exact number with steppers. Writes a number, never text; an emptied field writes null, a partial entry ("-", "1.") nothing. */
export const ChakraNumberInput = createComponentImplementation(NumberInputApi, ({props, accessibilityRef, validationErrorsRef}) => {
  const current = toNumber(props.value);
  // The binder types the writer by the prop (a number), but an emptied field must clear the value in the data model so
  // it agrees with what the user sees and a `required` check fails.
  const clear = props.setValue as ((v: number | null) => void) | undefined;
  // The field keeps what the user is typing ("-", "1.") even while it is not yet a number; a new value from the data
  // model replaces it.
  const [text, setText] = useState(asText(current));
  const [seen, setSeen] = useState(current);
  if (seen !== current) {
    setSeen(current);
    if (toNumber(text) !== current) setText(asText(current));
  }
  return (
    <InputField isValid={props.isValid} validationErrors={props.validationErrors} validationErrorsRef={validationErrorsRef}>
      <Field.Label>{props.label}</Field.Label>
      <NumberInput.Root
        value={text}
        min={props.min}
        max={props.max}
        step={props.step ?? 1}
        onValueChange={e => {
          setText(e.value);
          if (e.value === '') clear?.(null);
          else if (Number.isFinite(e.valueAsNumber)) props.setValue?.(e.valueAsNumber);
        }}
      >
        <NumberInput.Control />
        <NumberInput.Input ref={accessibilityRef} />
      </NumberInput.Root>
    </InputField>
  );
});
