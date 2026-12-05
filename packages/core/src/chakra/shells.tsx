import {createContext, useCallback, useContext, useState} from 'react';
import type {ReactNode, Ref} from 'react';
import {Box, Field, Flex, Heading, Text} from '@chakra-ui/react';
import type {ComponentContext} from '@a2ui/web_core/v1_0';
import {many} from './children';
import type {Build, Kid} from './children';
import {useHostedField} from './form';

/** True inside a disabled Fieldset: Chakra's own controls (a slider's thumb, say) are not native form controls, so the native `<fieldset disabled>` does not reach them. */
export const FieldsetDisabledContext = createContext(false);

/** True when the input is disabled itself or sits in a disabled Fieldset; undefined otherwise, so Chakra keeps its own default. */
export function useDisabled(disabled: unknown): true | undefined {
  const inDisabledFieldset = useContext(FieldsetDisabledContext);
  return disabled === true || inDisabledFieldset ? true : undefined;
}

type InputShellProps = Readonly<{
  /** The component's context; with it, a FormProvider above the surface can give the field rules and errors. */
  context?: ComponentContext;
  /** The bound value, which a FormProvider's `validate` checks. */
  value?: unknown;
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

/** Points `ref` at `element`, whichever kind of ref it is. */
function assignRef<T>(ref: Ref<T> | undefined, element: T | null): void {
  if (typeof ref === 'function') ref(element);
  else if (ref) (ref as {current: T | null}).current = element;
}

/** The description under a control, or nothing when there is none. */
const helperOf = (description: ReactNode): ReactNode => (description == null ? null : <Field.HelperText>{description}</Field.HelperText>);

/**
 * The one layout every Chakra catalog input shares: label above, the control, then the description below. One message
 * at a time replaces the description and marks the control invalid: the FormProvider's error for the field, then its
 * `validate` (once the field has been left once), then the first failing `@checks`.
 */
export function InputShell({context, value, label, description, isValid, disabled, validationErrors, accessibilityRef, validationErrorsRef, children}: InputShellProps) {
  const hosted = useHostedField(context);
  const [touched, setTouched] = useState(false);
  const ruleError = touched ? hosted.rules?.validate?.(value) : undefined;
  const checkError = isValid === false ? validationErrors?.[0] : undefined;
  const message = hosted.error ?? ruleError ?? checkError;
  const invalid = hosted.error !== undefined || ruleError !== undefined || isValid === false;
  const inDisabledFieldset = useContext(FieldsetDisabledContext);
  const off = disabled === true || inDisabledFieldset;
  const required = hosted.rules?.required === true;
  // Chakra marks a native control `required` but sets no aria-required, and a composite control (a radio group, a
  // slider) gets neither; so the control the accessibility ref reaches is marked here.
  const controlRef = useCallback(
    (element: HTMLElement | null) => {
      if (required) element?.setAttribute('aria-required', 'true');
      assignRef(accessibilityRef, element);
    },
    [accessibilityRef, required],
  );
  return (
    <Field.Root
      invalid={invalid}
      disabled={off || undefined}
      required={required || undefined}
      onBlur={hosted.rules?.validate ? () => setTouched(true) : undefined}
    >
      {label == null ? null : (
        <Field.Label>
          {label}
          <Field.RequiredIndicator />
        </Field.Label>
      )}
      {typeof children === 'function' ? children(required ? controlRef : accessibilityRef) : children}
      <div ref={validationErrorsRef}>
        {invalid && message ? <Field.ErrorText>{message}</Field.ErrorText> : helperOf(description)}
      </div>
    </Field.Root>
  );
}

type InputProps = {value?: unknown; setValue?: (value: unknown) => void; action?: unknown};

/**
 * The bound value and a `write` that sets it first, then sends the action, so the action's context carries the new value.
 * Given the component's context, a write also clears the FormProvider's error for the field: the user has edited it.
 */
export function useInputValue(props: InputProps, context?: ComponentContext): {value: unknown; write: (next: unknown) => void} {
  const hosted = useHostedField(context);
  return {
    value: props.value,
    write: next => {
      hosted.clear();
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
