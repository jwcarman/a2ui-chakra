import {createComponentImplementation} from '@a2ui/react';
import {Switch} from '@chakra-ui/react';
import {SwitchApi} from './catalog/apis';
import {InputField} from './field';
import {actionOf} from './shared';

/**
 * An on/off setting. Writes a boolean; with an action, flipping it writes the value first and then sends the action,
 * so an action context that reads the bound path carries the new value.
 */
export const ChakraSwitch = createComponentImplementation(SwitchApi, ({props, accessibilityRef, validationErrorsRef}) => (
  <InputField isValid={props.isValid} validationErrors={props.validationErrors} validationErrorsRef={validationErrorsRef}>
    <Switch.Root
      checked={props.value === true}
      onCheckedChange={e => {
        props.setValue?.(e.checked);
        actionOf(props.action)?.();
      }}
    >
      <Switch.HiddenInput ref={accessibilityRef} />
      <Switch.Control>
        <Switch.Thumb />
      </Switch.Control>
      <Switch.Label>{props.label}</Switch.Label>
    </Switch.Root>
  </InputField>
));
