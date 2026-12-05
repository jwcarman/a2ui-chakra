import {createContext, useContext, useMemo} from 'react';
import type {ReactNode} from 'react';
import type {ComponentContext} from '@a2ui/web_core/v1_0';

/** What a form host knows about one field, from its contract. Fixed for the life of the form. */
export type FieldRules = {
  /** Marks the field required: Chakra's indicator on its label and `aria-required` on its control. */
  required?: boolean;
  /** The most characters a TextField takes. Other inputs ignore it. */
  maxLength?: number;
  /** The message for a value that breaks the rule, or undefined. Runs once the field has been left once. */
  validate?: (value: unknown) => string | undefined;
};

export type FormProviderProps = Readonly<{
  /** The rules of the field bound to `path`, an absolute data-model path ("/items/3/qty"); undefined for none. */
  rulesFor?: (path: string) => FieldRules | undefined;
  /** Current errors by absolute path: the server's, or the host's own check at submit. Each shows until its field is edited. */
  errors?: Readonly<Record<string, string | undefined>>;
  /** Called when the user edits a field that has an error in `errors`; the host drops it. */
  clearError?: (path: string) => void;
  children: ReactNode;
}>;

type FormHost = Omit<FormProviderProps, 'children'>;

const FormHostContext = createContext<FormHost | undefined>(undefined);

/**
 * Lets an app outside the surface (a form library, a contract) give every input it contains rules and errors, keyed
 * by the absolute data-model path each input's `value` is bound to. Without one, inputs behave as they always have.
 */
export function FormProvider({rulesFor, errors, clearError, children}: FormProviderProps) {
  const host = useMemo<FormHost>(() => ({rulesFor, errors, clearError}), [rulesFor, errors, clearError]);
  return <FormHostContext.Provider value={host}>{children}</FormHostContext.Provider>;
}

/** The absolute data-model path a component's `prop` (`value` by default) is bound to; undefined for a literal value or no context. */
export function boundPath(context: ComponentContext | undefined, prop = 'value'): string | undefined {
  const raw: unknown = context?.componentModel.properties[prop];
  if (raw == null || typeof raw !== 'object') return undefined;
  const path = (raw as Record<string, unknown>)['@path'] ?? (raw as Record<string, unknown>).path;
  return typeof path === 'string' ? context?.dataContext.resolvePath(path) : undefined;
}

/** What the form host says about the field of `context`: its path, rules, current error and how to clear that error. */
export type HostedField = {path?: string; rules?: FieldRules; error?: string; clear: () => void};

/** The form host's view of one input, from the input's component context. Asks nothing when there is no host or path. */
export function useHostedField(context: ComponentContext | undefined): HostedField {
  const host = useContext(FormHostContext);
  const path = host ? boundPath(context) : undefined;
  const rules = useMemo(() => (path === undefined ? undefined : host?.rulesFor?.(path)), [host, path]);
  const error = path === undefined ? undefined : host?.errors?.[path];
  return {
    path,
    rules,
    error,
    clear: () => {
      if (path !== undefined && error !== undefined) host?.clearError?.(path);
    },
  };
}
