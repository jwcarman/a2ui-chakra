import {useState, type ReactNode} from 'react';
import {A2uiFormProvider} from '../../src/index';
import type {FieldRules} from '../../src/index';

/** What a test sets up for a hosted surface, and what it reads back: the paths asked about and the errors cleared. */
export type Hosting = {
  rules?: Record<string, FieldRules>;
  errors?: Record<string, string>;
  asked: string[];
  cleared: string[];
};

export const hosting = (rules: Record<string, FieldRules> = {}, errors: Record<string, string> = {}): Hosting => ({
  rules,
  errors,
  asked: [],
  cleared: [],
});

/** A form host as an app would write one: fixed rules by path, and errors it holds in state and drops when cleared. */
function Host({hosting: h, children}: Readonly<{hosting: Hosting; children: ReactNode}>) {
  const [errors, setErrors] = useState<Record<string, string>>(h.errors ?? {});
  return (
    <A2uiFormProvider
      rulesFor={path => {
        h.asked.push(path);
        return h.rules?.[path];
      }}
      errors={errors}
      clearError={path => {
        h.cleared.push(path);
        setErrors(prev => Object.fromEntries(Object.entries(prev).filter(([p]) => p !== path)));
      }}
    >
      {children}
    </A2uiFormProvider>
  );
}

/** A `wrap` for renderMessages that hosts the surfaces in `h`. */
export const hostIn = (h: Hosting) => (surfaces: ReactNode) => <Host hosting={h}>{surfaces}</Host>;
