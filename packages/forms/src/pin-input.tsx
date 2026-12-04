import {createComponentImplementation} from '@a2ui/react';
import {PinInput} from '@chakra-ui/react';
import {toText} from '@jwcarman/a2ui-chakra';
import {PinInputApi} from './catalog/apis';
import {InputField} from './field';
import {clampInt} from './shared';

/** One slot per character; a slot is identified by its position, which never changes for a given length. */
const slotsOf = (length: number): number[] => Array.from({length}, (_, slot) => slot);

/** A short one-time code, one box per character. Writes the characters typed so far as one string. */
export const ChakraPinInput = createComponentImplementation(PinInputApi, ({props, accessibilityRef, validationErrorsRef}) => {
  const length = clampInt(props.length, 4, 8, 6);
  const chars = [...toText(props.value)];
  const value = slotsOf(length).map(slot => chars[slot] ?? '');
  return (
    <InputField isValid={props.isValid} validationErrors={props.validationErrors} validationErrorsRef={validationErrorsRef}>
      <PinInput.Root count={length} value={value} mask={props.mask === true} type="alphanumeric" otp onValueChange={e => props.setValue?.(e.valueAsString)}
        display="flex" flexDirection="column" alignItems="flex-start" gap="1.5">
        <PinInput.Label>{props.label}</PinInput.Label>
        <PinInput.HiddenInput />
        <PinInput.Control ref={accessibilityRef}>
          {slotsOf(length).map(slot => (
            <PinInput.Input key={slot} index={slot} />
          ))}
        </PinInput.Control>
      </PinInput.Root>
    </InputField>
  );
});
