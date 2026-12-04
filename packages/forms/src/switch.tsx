import {createComponentImplementation} from '@a2ui/react';
import {Switch} from '@chakra-ui/react';
import {SwitchApi} from './catalog/apis';
import {InputField} from './field';

/** An on/off setting. Writes a boolean. */
export const ChakraSwitch = createComponentImplementation(SwitchApi, ({props, accessibilityRef, validationErrorsRef}) => (
  <InputField isValid={props.isValid} validationErrors={props.validationErrors} validationErrorsRef={validationErrorsRef}>
    <Switch.Root checked={props.value === true} onCheckedChange={e => props.setValue?.(e.checked)}>
      <Switch.HiddenInput ref={accessibilityRef} />
      <Switch.Control>
        <Switch.Thumb />
      </Switch.Control>
      <Switch.Label>{props.label}</Switch.Label>
    </Switch.Root>
  </InputField>
));
