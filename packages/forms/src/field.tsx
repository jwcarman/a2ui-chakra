import type {ReactNode} from 'react';
import {Field} from '@chakra-ui/react';

type InputFieldProps = Readonly<{
  isValid?: boolean;
  validationErrors?: string[];
  validationErrorsRef?: (element: Element | null) => void;
  children: ReactNode;
}>;

/**
 * The frame every forms input shares with the basic inputs: a Field marked invalid when a check fails, with the
 * check messages under the input. The errors element is the one the binder points `aria-describedby` at.
 */
export function InputField({isValid, validationErrors, validationErrorsRef, children}: InputFieldProps) {
  return (
    <Field.Root invalid={isValid === false}>
      {children}
      <div ref={validationErrorsRef}>{validationErrors?.length ? <Field.ErrorText>{validationErrors.join(' ')}</Field.ErrorText> : null}</div>
    </Field.Root>
  );
}
