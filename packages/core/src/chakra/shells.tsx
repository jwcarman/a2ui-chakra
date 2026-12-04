import {createContext, useContext} from 'react';
import type {ReactNode, Ref} from 'react';
import {Box, Field, Flex, Heading, Text} from '@chakra-ui/react';
import {many} from './children';
import type {Build, Kid} from './children';

/** True inside a disabled Fieldset: Chakra's own controls (a slider's thumb, say) are not native form controls, so the native `<fieldset disabled>` does not reach them. */
export const FieldsetDisabledContext = createContext(false);

/** True when the input is disabled itself or sits in a disabled Fieldset; undefined otherwise, so Chakra keeps its own default. */
export function useDisabled(disabled: unknown): true | undefined {
  const inDisabledFieldset = useContext(FieldsetDisabledContext);
  return disabled === true || inDisabledFieldset ? true : undefined;
}

type InputShellProps = Readonly<{
  label?: ReactNode;
  description?: ReactNode;
  isValid?: boolean;
  /** True makes the control read-only; Chakra's controls read it from the field. */
  disabled?: boolean;
  validationErrors?: string[];
  accessibilityRef?: Ref<HTMLElement>;
  validationErrorsRef?: (element: Element | null) => void;
  /** The control, or a function that receives `accessibilityRef` to attach it to the control. */
  children: ReactNode | ((accessibilityRef: Ref<HTMLElement> | undefined) => ReactNode);
}>;

/** The description under a control, or nothing when there is none. */
const helperOf = (description: ReactNode): ReactNode => (description == null ? null : <Field.HelperText>{description}</Field.HelperText>);

/**
 * The one layout every Chakra catalog input shares: label above, the control, then the description below. While a
 * check fails the first error replaces the description and the control is marked invalid.
 */
export function InputShell({label, description, isValid, disabled, validationErrors, accessibilityRef, validationErrorsRef, children}: InputShellProps) {
  const error = validationErrors?.[0];
  const invalid = isValid === false;
  const inDisabledFieldset = useContext(FieldsetDisabledContext);
  const off = disabled === true || inDisabledFieldset;
  return (
    <Field.Root invalid={invalid} disabled={off || undefined}>
      {label == null ? null : <Field.Label>{label}</Field.Label>}
      {typeof children === 'function' ? children(accessibilityRef) : children}
      <div ref={validationErrorsRef}>
        {invalid && error ? <Field.ErrorText>{error}</Field.ErrorText> : helperOf(description)}
      </div>
    </Field.Root>
  );
}

type InputProps = {value?: unknown; setValue?: (value: unknown) => void; action?: unknown};

/** The bound value and a `write` that sets it first, then sends the action, so the action's context carries the new value. */
export function useInputValue(props: InputProps): {value: unknown; write: (next: unknown) => void} {
  return {
    value: props.value,
    write: next => {
      props.setValue?.(next);
      if (typeof props.action === 'function') (props.action as () => void)();
    },
  };
}

type ContainerShellProps = Readonly<{
  title?: ReactNode;
  description?: ReactNode;
  actions?: unknown;
  buildChild: Build;
  children: ReactNode;
}>;

/** The one layout every container shares: title, description, the content, then the action buttons. */
export function ContainerShell({title, description, actions, buildChild, children}: ContainerShellProps) {
  const footer = many(actions as Kid[] | undefined, buildChild);
  return (
    <Flex direction="column" gap="3">
      {title == null && description == null ? null : (
        <Box>
          {title == null ? null : <Heading size="md">{title}</Heading>}
          {description == null ? null : <Text color="fg.muted">{description}</Text>}
        </Box>
      )}
      {children}
      {footer.length ? <Flex gap="2" wrap="wrap">{footer}</Flex> : null}
    </Flex>
  );
}
