import {createContext, useCallback, useContext, useEffect, useId, useRef, useState} from 'react';
import type {ReactNode, Ref} from 'react';
import {flushSync} from 'react-dom';
import {Box, Field, Flex, Heading, Text} from '@chakra-ui/react';
import {many} from './children';
import type {Build, Kid} from './children';
import {useHostedField} from './form';
import {FormErrorsContext, RevealPanelContext} from './form-errors';

/** True inside a disabled Fieldset: Chakra's own controls (a slider's thumb, say) are not native form controls, so the native `<fieldset disabled>` does not reach them. */
export const FieldsetDisabledContext = createContext(false);

/** True when the input is disabled itself or sits in a disabled Fieldset; undefined otherwise, so Chakra keeps its own default. */
export function useDisabled(disabled: unknown): true | undefined {
  const inDisabledFieldset = useContext(FieldsetDisabledContext);
  return disabled === true || inDisabledFieldset ? true : undefined;
}

type InputShellProps = Readonly<{
  /** The bound value, which an A2uiFormProvider's `validate` checks. */
  value?: unknown;
  label?: ReactNode;
  description?: ReactNode;
  isValid?: boolean;
  /** True makes the control read-only; Chakra's controls read it from the field. */
  disabled?: boolean;
  validationErrors?: string[];
  /**
   * The input's own rule's message (an invalid phone number, say), or undefined while the value passes. It shows once
   * the field has been left once, after the host's `validate` and before `@checks`; while defined, the Form the input
   * is in sends nothing.
   */
  builtInError?: string;
  /** Like `builtInError`, for text that is not a value yet (an amount that does not parse): it shows ahead of the host's `validate`. */
  parseError?: string;
  accessibilityRef?: Ref<HTMLElement>;
  validationErrorsRef?: (element: Element | null) => void;
  /** The control, or a function that receives `accessibilityRef` to attach it to the control. */
  children: ReactNode | ((accessibilityRef: Ref<HTMLElement> | undefined) => ReactNode);
}>;

/**
 * Focuses `element`, trying again on the next frames while it does not take focus: a panel just opened by a reveal may
 * still be hidden for a frame or two while it animates in.
 */
function focusWhenShown(element: HTMLElement | null, tries = 10): void {
  if (element === null) return;
  element.focus();
  if (document.activeElement === element || tries === 0) return;
  requestAnimationFrame(() => focusWhenShown(element, tries - 1));
}

/** Points `ref` at `element`, whichever kind of ref it is. */
function assignRef<T>(ref: Ref<T> | undefined, element: T | null): void {
  if (typeof ref === 'function') ref(element);
  else if (ref) (ref as {current: T | null}).current = element;
}

/** Roles that ARIA gives no aria-required. */
const NO_ARIA_REQUIRED = new Set(['slider', 'group']);

/** The description under a control, or nothing when there is none. */
const helperOf = (description: ReactNode): ReactNode =>
  description == null ? null : <Field.HelperText>{description}</Field.HelperText>;

/**
 * The one layout every Chakra catalog input shares: label above, the control, then the description below. One message
 * at a time replaces the description and marks the control invalid: the A2uiFormProvider's error for the field, then the
 * input's parse error, then the provider's `validate`, then the input's built-in error (those three once the field has
 * been left once, or once a held submit reveals them), then the first failing `@checks`. A parse or built-in error is
 * reported to the Form the input is in, which sends nothing while any enabled input has one.
 */
export function InputShell({
  value,
  label,
  description,
  isValid,
  disabled,
  validationErrors,
  builtInError,
  parseError,
  accessibilityRef,
  validationErrorsRef,
  children,
}: InputShellProps) {
  const hosted = useHostedField();
  const [touched, setTouched] = useState(false);
  const shown = (error: string | undefined) => (touched ? error : undefined);
  const ruleError = touched ? hosted.rules?.validate?.(value) : undefined;
  const checkError = isValid === false ? validationErrors?.[0] : undefined;
  const message = hosted.error ?? shown(parseError) ?? ruleError ?? shown(builtInError) ?? checkError;
  const invalid = message !== undefined || isValid === false;
  const inDisabledFieldset = useContext(FieldsetDisabledContext);
  const off = disabled === true || inDisabledFieldset;
  const required = hosted.rules?.required === true;
  const control = useRef<HTMLElement | null>(null);
  // Chakra marks a native control `required` but sets no aria-required, and a radio group gets neither; so the control
  // the accessibility ref reaches is marked here. ARIA allows no aria-required on a slider or a group: those show the
  // indicator on their label only. The control is also what a held submit focuses.
  const ref = useCallback(
    (element: HTMLElement | null) => {
      control.current = element;
      if (required && !NO_ARIA_REQUIRED.has(element?.getAttribute('role') ?? ''))
        element?.setAttribute('aria-required', 'true');
      assignRef(accessibilityRef, element);
    },
    [accessibilityRef, required],
  );
  const formErrors = useContext(FormErrorsContext);
  const revealPanel = useContext(RevealPanelContext);
  const id = useId();
  // A disabled input cannot be fixed or focused, so it holds nothing.
  const held = off ? undefined : (parseError ?? builtInError);
  useEffect(() => {
    if (formErrors === undefined || held === undefined) return undefined;
    // The panels open, and the message shows, before the press goes on to focus the control.
    const reveal = () =>
      flushSync(() => {
        revealPanel?.();
        setTouched(true);
      });
    formErrors.report(id, {
      message: held,
      focus: () => focusWhenShown(control.current),
      reveal,
      element: () => control.current,
    });
    return () => formErrors.report(id, undefined);
  }, [formErrors, revealPanel, id, held]);
  return (
    <Field.Root
      invalid={invalid}
      disabled={off || undefined}
      required={required || undefined}
      onBlur={() => setTouched(true)}
    >
      {label == null ? null : (
        <Field.Label>
          {label}
          <Field.RequiredIndicator />
        </Field.Label>
      )}
      {typeof children === 'function' ? children(ref) : children}
      <div ref={validationErrorsRef}>
        {invalid && message ? <Field.ErrorText>{message}</Field.ErrorText> : helperOf(description)}
      </div>
    </Field.Root>
  );
}

type InputProps = {value?: unknown; setValue?: (value: unknown) => void; action?: unknown};

/**
 * The bound value and a `write` that sets it first, then sends the action, so the action's context carries the new value.
 * A write also clears the A2uiFormProvider's error for the field: the user has edited it.
 */
export function useInputValue(props: InputProps): {value: unknown; write: (next: unknown) => void} {
  const hosted = useHostedField();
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
  /** Where the action buttons go: after the content (the default) or in the title row. */
  actionsPlacement?: 'footer' | 'header';
  /** Buttons of the host's, drawn before `actions` in the same row (a Form's FormExtraActionsContext). */
  leading?: ReactNode;
  buildChild: Build;
  children: ReactNode;
}>;

/**
 * The one layout every container shares: title, description, the content, then the action buttons on the right (or
 * them beside the title).
 */
export function ContainerShell({
  title,
  description,
  actions,
  actionsPlacement = 'footer',
  leading,
  buildChild,
  children,
}: ContainerShellProps) {
  const own = many(actions as Kid[] | undefined, buildChild);
  const hasButtons = own.length > 0 || leading != null;
  const inHeader = actionsPlacement === 'header' && hasButtons;
  const buttons = (
    <>
      {leading}
      {own}
    </>
  );
  const heading =
    title == null && description == null ? null : (
      <Box flex="1" minW="0">
        {title == null ? null : <Heading size="md">{title}</Heading>}
        {description == null ? null : <Text color="fg.muted">{description}</Text>}
      </Box>
    );
  return (
    <Flex direction="column" gap="3">
      {inHeader ? (
        <Flex gap="3" align="flex-start" wrap="wrap">
          {heading ?? <Box flex="1" minW="0" />}
          <Flex gap="2" wrap="wrap">
            {buttons}
          </Flex>
        </Flex>
      ) : (
        heading
      )}
      {children}
      {hasButtons && !inHeader ? (
        <Flex gap="2" wrap="wrap" justify="flex-end">
          {buttons}
        </Flex>
      ) : null}
    </Flex>
  );
}
