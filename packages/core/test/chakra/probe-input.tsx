import type {Ref} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {Input} from '@chakra-ui/react';
import {CommonSchemas as C} from '@a2ui/web_core/v1_0';
import {InputShell, useInputValue} from '../../src/index';
import {defineInput} from '../../src/catalog/index';

// An extension input whose built-in and parse errors come from props (bound to the data model in tests), so the Form
// registry and the shell's message order can be tested before any catalog input has a built-in rule.

export const ProbeApi = defineInput(
  'Probe',
  C.DynamicString.describe('The text.'),
  {
    problem: C.DynamicString.optional().describe('The built-in error, if any.'),
    unparsed: C.DynamicString.optional().describe('The parse error, if any.'),
  },
  'A probe input.',
);

const orNone = (text: unknown): string | undefined => (typeof text === 'string' && text !== '' ? text : undefined);

export const Probe = createComponentImplementation(ProbeApi, ({props, accessibilityRef, validationErrorsRef}) => {
  const {value, write} = useInputValue(props);
  return (
    <InputShell
      {...props}
      builtInError={orNone(props.problem)}
      parseError={orNone(props.unparsed)}
      accessibilityRef={accessibilityRef}
      validationErrorsRef={validationErrorsRef}
    >
      {ref => (
        <Input
          ref={ref as Ref<HTMLInputElement>}
          value={typeof value === 'string' ? value : ''}
          onChange={e => write(e.target.value)}
        />
      )}
    </InputShell>
  );
});

export const probeExtension = {name: 'probe', apis: [ProbeApi], instructions: ''};
export const probeImplementations = {name: 'probe', implementations: [Probe]};
