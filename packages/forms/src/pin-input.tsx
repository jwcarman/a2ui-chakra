import {useState} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {PinInput} from '@chakra-ui/react';
import {toText} from '@jwcarman/a2ui-chakra';
import {PinInputApi} from './catalog/apis';
import {InputField} from './field';
import {clampInt} from './shared';

/** The positions of the boxes, 0 to length - 1. */
const slotsOf = (length: number): number[] => Array.from({length}, (_, slot) => slot);

/** One box per character of `code`, in order. */
const boxesOf = (code: string): string[] => [...code];

/**
 * A short one-time code, one box per character. Writes the characters typed so far as one string.
 *
 * The boxes are kept here rather than rebuilt from that string: clearing a middle box leaves a gap the joined string
 * cannot show, and rebuilding from it would shift the later characters left. A value from the data model replaces the
 * boxes only when it is not the string this component wrote itself (the agent, or another input, changed it).
 */
export const ChakraPinInput = createComponentImplementation(PinInputApi, ({props, accessibilityRef, validationErrorsRef}) => {
  const length = clampInt(props.length, 4, 8, 6);
  const code = toText(props.value);
  const [boxes, setBoxes] = useState(() => boxesOf(code));
  const [seen, setSeen] = useState(code);
  const [written, setWritten] = useState<string | undefined>(undefined);
  if (seen !== code) {
    setSeen(code);
    if (code !== written) setBoxes(boxesOf(code));
  }
  const value = slotsOf(length).map(slot => boxes[slot] ?? '');
  return (
    <InputField isValid={props.isValid} validationErrors={props.validationErrors} validationErrorsRef={validationErrorsRef}>
      <PinInput.Root
        count={length}
        value={value}
        mask={props.mask === true}
        type="alphanumeric"
        otp
        onValueChange={e => {
          setBoxes(e.value);
          setWritten(e.valueAsString);
          props.setValue?.(e.valueAsString);
        }}
        display="flex"
        flexDirection="column"
        alignItems="flex-start"
        gap="1.5"
      >
        <PinInput.Label>{props.label}</PinInput.Label>
        <PinInput.HiddenInput />
        <PinInput.Control ref={accessibilityRef}>
          {/* The slots are fixed positions: box n is always the n-th character, so its position is a stable key. */}
          {slotsOf(length).map(slot => (
            <PinInput.Input key={`pin-${slot}`} index={slot} />
          ))}
        </PinInput.Control>
      </PinInput.Root>
    </InputField>
  );
});
