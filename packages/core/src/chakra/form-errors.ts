import {createContext, useState} from 'react';

/** An input that shows, or would show once left, a built-in or parse error. */
export type FormErrorEntry = {
  message: string;
  /** Moves focus to the input's control. */
  focus: () => void;
  /** Brings the input into view (its Tab selected, its Accordion section open) and shows its message, though it was never left. */
  reveal: () => void;
  /** The element `focus` moves to, which places the input in document order; null before it mounts. */
  element: () => Element | null;
};

/** What a Form knows of the built-in errors of the inputs inside it. */
export type FormErrors = {
  /** Records the input `id`'s error, or withdraws it when `entry` is undefined. */
  report(id: string, entry: FormErrorEntry | undefined): void;
  /** The input in error that comes first in the document, or undefined when none is. */
  first(): Pick<FormErrorEntry, 'focus' | 'reveal'> | undefined;
};

/**
 * Brings the panel an input sits in into view: selects its Tab, or opens its Accordion section, after bringing the panels
 * around that one into view. Undefined outside any such panel. A held submit calls it before focusing the input.
 */
export const RevealPanelContext = createContext<(() => void) | undefined>(undefined);

/** The Form an input is in; undefined outside a Form, where nothing is held. */
export const FormErrorsContext = createContext<FormErrors | undefined>(undefined);

/** Negative when `a` comes before `b` in the document; an entry not yet in the document goes last. */
function byDocumentOrder(a: FormErrorEntry, b: FormErrorEntry): number {
  const x = a.element();
  const y = b.element();
  if (x === y) return 0;
  if (x === null || y === null) return (x === null ? 1 : 0) - (y === null ? 1 : 0);
  return x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
}

/** A Form's registry, the same for the Form's whole life. */
export function useFormErrorsRegistry(): FormErrors {
  const [registry] = useState<FormErrors>(() => {
    const entries = new Map<string, FormErrorEntry>();
    return {
      report(id, entry) {
        if (entry === undefined) entries.delete(id);
        else entries.set(id, entry);
      },
      first() {
        return [...entries.values()].sort(byDocumentOrder)[0];
      },
    };
  });
  return registry;
}
