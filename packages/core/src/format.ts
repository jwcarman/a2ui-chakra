import {createContext, useContext, useMemo} from 'react';
import type {Format} from './catalog/chakra/rules';
import {toText} from './text';

/** How a number is shown: the catalog's five formats. */
export type NumberFormat = Format;

export type Formatter = {
  /** Display-only formatting: the value itself is never altered. Non-numbers are shown as text, null/undefined as ''. */
  format(v: unknown, f?: NumberFormat): string;
};

export function createFormatter({locale, currency}: {locale?: string; currency: string}): Formatter {
  const formats: Record<NumberFormat, Intl.NumberFormat> = {
    integer: new Intl.NumberFormat(locale, {maximumFractionDigits: 0}),
    currency: new Intl.NumberFormat(locale, {style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: 0}),
    decimal: new Intl.NumberFormat(locale, {maximumFractionDigits: 2}),
    percent: new Intl.NumberFormat(locale, {style: 'percent', maximumFractionDigits: 1}),
    compact: new Intl.NumberFormat(locale, {notation: 'compact', maximumFractionDigits: 1}),
  };
  return {
    format: (v, f) => (typeof v === 'number' && f && Object.hasOwn(formats, f) ? formats[f].format(v) : toText(v)),
  };
}

export const FormatterContext = createContext<Formatter>(createFormatter({currency: 'USD'}));

/** The formatter for the provider's locale and currency. */
export const useFormatter = () => useContext(FormatterContext);

/** Memoised formatter for a locale/currency pair; used by the provider. */
export const useCreateFormatter = (locale: string | undefined, currency: string) =>
  useMemo(() => createFormatter({locale, currency}), [locale, currency]);

// Axis and tooltip labels for time: "2025-03" -> "Mar 25", "2025-Q2" -> "Q2 25", "2025-03-07" -> "Mar 7". Anything else is shown as is.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const axisLabel = (v: unknown): string => {
  const s = toText(v);
  let m = /^(\d{4})-(\d{2})$/.exec(s);
  if (m && +m[2]! >= 1 && +m[2]! <= 12) return `${MONTHS[+m[2]! - 1]} ${m[1]!.slice(2)}`;
  m = /^(\d{4})-Q([1-4])$/.exec(s);
  if (m) return `Q${m[2]} ${m[1]!.slice(2)}`;
  m = /^\d{4}-(\d{2})-(\d{2})$/.exec(s);
  if (m && +m[1]! >= 1 && +m[1]! <= 12) return `${MONTHS[+m[1]! - 1]} ${+m[2]!}`;
  return s;
};
