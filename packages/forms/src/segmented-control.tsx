import {useId} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {SegmentGroup, Stack, Text, VisuallyHidden} from '@chakra-ui/react';
import {toText} from '@jwcarman/a2ui-chakra';
import {SegmentedControlApi} from './catalog/apis';
import {InputField} from './field';
import {actionOf, optionsFrom} from './shared';

/**
 * A few views or modes side by side. Writes the chosen option's value; with an action, choosing writes the value first
 * and then sends the action, so an action context that reads the bound path carries the new choice. The label always
 * names the group, even when it is hidden on screen.
 */
export const ChakraSegmentedControl = createComponentImplementation(SegmentedControlApi, ({props, accessibilityRef, validationErrorsRef}) => {
  const labelId = useId();
  const options = optionsFrom(props.options);
  const value = toText(props.value);
  const label = toText(props.label);
  return (
    <InputField isValid={props.isValid} validationErrors={props.validationErrors} validationErrorsRef={validationErrorsRef}>
      <Stack gap="1.5" align="flex-start" maxW="100%">
        {props.hideLabel === true ? (
          <VisuallyHidden id={labelId}>{label}</VisuallyHidden>
        ) : (
          <Text id={labelId} textStyle="sm" fontWeight="medium">
            {label}
          </Text>
        )}
        <SegmentGroup.Root
          ref={accessibilityRef}
          aria-labelledby={labelId}
          value={options.some(o => o.value === value) ? value : null}
          onValueChange={e => {
            props.setValue?.(e.value ?? '');
            actionOf(props.action)?.();
          }}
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
