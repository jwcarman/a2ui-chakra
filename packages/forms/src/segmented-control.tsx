import {useId} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {SegmentGroup, Stack, Text} from '@chakra-ui/react';
import {toText} from '@jwcarman/a2ui-chakra';
import {SegmentedControlApi} from './catalog/apis';
import {InputField} from './field';
import {optionalText, optionsFrom} from './shared';

/** A few views or modes side by side. Writes the chosen option's value. */
export const ChakraSegmentedControl = createComponentImplementation(SegmentedControlApi, ({props, accessibilityRef, validationErrorsRef}) => {
  const labelId = useId();
  const label = optionalText(props.label);
  const options = optionsFrom(props.options);
  const value = toText(props.value);
  return (
    <InputField isValid={props.isValid} validationErrors={props.validationErrors} validationErrorsRef={validationErrorsRef}>
      <Stack gap="1.5" align="flex-start" maxW="100%">
        {label === undefined ? null : (
          <Text id={labelId} textStyle="sm" fontWeight="medium">
            {label}
          </Text>
        )}
        <SegmentGroup.Root
          ref={accessibilityRef}
          aria-labelledby={label === undefined ? undefined : labelId}
          value={options.some(o => o.value === value) ? value : null}
          onValueChange={e => props.setValue?.(e.value ?? '')}
          maxW="100%"
          overflowX="auto"
        >
          <SegmentGroup.Indicator />
          {options.map(o => (
            <SegmentGroup.Item key={o.value} value={o.value}>
              <SegmentGroup.ItemText>{o.label}</SegmentGroup.ItemText>
              <SegmentGroup.ItemHiddenInput />
            </SegmentGroup.Item>
          ))}
        </SegmentGroup.Root>
      </Stack>
    </InputField>
  );
});
