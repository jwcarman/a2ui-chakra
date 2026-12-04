import {createContext, useContext, useMemo} from 'react';
import type {Format} from './catalog/chakra/rules';
import {toText} from './text';

/** The catalog's five formats, plus the older `int`, `pct` and `decimal1`, which stay until the old components go. */
export type NumberFormat = Format | 'int' | 'pct' | 'decimal1';

export type Formatter = {
  /** Display-only formatting: the value itself is never altered. Non-numbers are shown as text, null/undefined as ''. */
  format(v: unknown, f?: NumberFormat): string;
  /** Compact display of a number: whole when large or integral, else one decimal. */
  nice(n: number, unit?: string, suffix?: string): string;
};

export function createFormatter({locale, currency}: {locale?: string; currency: string}): Formatter {
  const int = new Intl.NumberFormat(locale, {maximumFractionDigits: 0});
  const formats: Record<NumberFormat, Intl.NumberFormat> = {
    int,
    currency: new Intl.NumberFormat(locale, {style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: 0}),
    pct: new Intl.NumberFormat(locale, {style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1}),
    decimal1: new Intl.NumberFormat(locale, {minimumFractionDigits: 1, maximumFractionDigits: 1, useGrouping: false}),
    integer: int,
    decimal: new Intl.NumberFormat(locale, {maximumFractionDigits: 2}),
    percent: new Intl.NumberFormat(locale, {style: 'percent', maximumFractionDigits: 1}),
    compact: new Intl.NumberFormat(locale, {notation: 'compact', maximumFractionDigits: 1}),
  };
  const oneDecimal = formats.decimal1;
  return {
    format: (v, f) => (typeof v === 'number' && f && Object.hasOwn(formats, f) ? formats[f].format(v) : toText(v)),
    nice: (n, unit = '', suffix = '') =>
      `${unit}${Number.isInteger(n) || Math.abs(n) >= 100 ? int.format(n) : oneDecimal.format(n)}${suffix}`,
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
