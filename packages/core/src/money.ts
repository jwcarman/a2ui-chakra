import {toText} from './text';

/** An amount of money: whole minor units of its currency (cents for USD), never a fraction. */
export type Money = {minorUnits: number; currency: string};

/** What reading typed text gives: an amount, a message saying why not, or nothing typed. */
export type Parsed = {minorUnits: number} | {message: string} | {empty: true};

/** Whether `v` is a `Money`: an object with safe-integer `minorUnits` and a currency code Intl accepts. */
export function isMoney(v: unknown): v is Money {
  if (typeof v !== 'object' || v === null) return false;
  const {minorUnits, currency} = v as Record<string, unknown>;
  if (typeof minorUnits !== 'number' || !Number.isSafeInteger(minorUnits)) return false;
  if (typeof currency !== 'string' || !/^[A-Z]{3}$/.test(currency)) return false;
  try {
    new Intl.NumberFormat('en', {style: 'currency', currency});
    return true;
  } catch {
    return false;
  }
}

/** How many minor-unit digits `currency` has: the override's if given, else Intl's (CLDR's). */
export function digitsOf(currency: string, overrides?: Record<string, number>): number {
  const override = overrides?.[currency];
  if (override !== undefined) return override;
  return new Intl.NumberFormat('en', {style: 'currency', currency})
    .formatToParts(0)
    .filter(part => part.type === 'fraction')
    .reduce((count, part) => count + part.value.length, 0);
}

/** `minorUnits` as decimal text (`15050` → `"150.50"`), by string arithmetic: no floating point. */
export function decimalTextOf(minorUnits: number, digits: number): string {
  const sign = minorUnits < 0 ? '-' : '';
  const text = String(Math.abs(minorUnits)).padStart(digits + 1, '0');
  if (digits === 0) return sign + text;
  return `${sign}${text.slice(0, -digits)}.${text.slice(-digits)}`;
}

/** `minorUnits` with exactly `digits` fraction digits, formatted by `options` in `locale`. */
function formatMinor(
  minorUnits: number,
  digits: number,
  locale: string | undefined,
  options: Intl.NumberFormatOptions = {},
): string {
  // A decimal string, not a number, so no amount passes through floating point on its way out.
  return new Intl.NumberFormat(locale, {
    ...options,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(decimalTextOf(minorUnits, digits) as unknown as number);
}

/** `minorUnits` with `digits` fraction digits in `locale`'s marks (`150.50`, `1.234,56`), with no symbol; `parseAmount` reads it back. */
export function amountText(minorUnits: number, digits: number, locale?: string): string {
  return formatMinor(minorUnits, digits, locale);
}

/** `v` as money in `locale` (`$150.00`, `¥150`, `1.234,56 €`), or its plain text when it is not money. */
export function formatMoney(v: unknown, opts: {locale?: string; digits?: Record<string, number>}): string {
  if (!isMoney(v)) return toText(v);
  try {
    return formatMinor(v.minorUnits, digitsOf(v.currency, opts.digits), opts.locale, {
      style: 'currency',
      currency: v.currency,
    });
  } catch {
    return toText(v);
  }
}

/** Marks some locales put around a number to fix its direction; they carry no meaning for its value. */
const BIDI_MARKS = /[\u200E\u200F\u061C]/g;

/** Minus signs other than the ASCII hyphen-minus: the minus sign, and its small and full-width forms. */
const MINUS_SIGNS = /[\u2212\uFE63\uFF0D]/g;

/** Text as a person types it: any space a plain one, any apostrophe a straight one, any minus sign a hyphen, no bidi marks. */
export function typed(text: string): string {
  return text.replaceAll(/\s/g, ' ').replaceAll('’', "'").replaceAll(MINUS_SIGNS, '-').replaceAll(BIDI_MARKS, '');
}

/** The decimal mark and thousands separator `locale` writes numbers with, as `typed` makes them. */
export function numberMarks(locale?: string): {decimal: string; group: string} {
  // 10000.5 because some locales group only past four digits.
  const parts = new Intl.NumberFormat(locale).formatToParts(10000.5);
  const mark = (type: string, fallback: string) => typed(parts.find(part => part.type === type)?.value ?? fallback);
  return {decimal: mark('decimal', '.'), group: mark('group', ',')};
}

/** `text` with `locale`'s own digits (Arabic-Indic, say) written as ASCII ones. */
function asciiDigits(text: string, locale?: string): string {
  const format = new Intl.NumberFormat(locale, {useGrouping: false});
  const digits = new Map<string, string>();
  for (let d = 0; d <= 9; d++) digits.set(format.format(d), String(d));
  return [...text].map(c => digits.get(c) ?? c).join('');
}

/** The currency's narrow symbol and the side of the amount `locale` writes it on. */
export function currencyPlacement(currency: string, locale?: string): {symbol: string; side: 'before' | 'after'} {
  const parts = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
  }).formatToParts(1);
  const symbol = parts.find(part => part.type === 'currency')?.value ?? currency;
  const amountAt = parts.findIndex(part => part.type === 'integer');
  const before = parts.slice(0, amountAt).some(part => part.type === 'currency');
  return {symbol, side: before ? 'before' : 'after'};
}

/** Every way `locale` might write `currency` before or after an amount: narrow and standard symbols, and the code. */
function currencyMarks(currency: string, locale?: string): string[] {
  const marks = new Set<string>([currency]);
  for (const display of ['narrowSymbol', 'symbol', 'code'] as const) {
    for (const where of [locale, 'en']) {
      try {
        const part = new Intl.NumberFormat(where, {style: 'currency', currency, currencyDisplay: display})
          .formatToParts(1)
          .find(p => p.type === 'currency');
        if (part) marks.add(typed(part.value));
      } catch {
        // A currency Intl does not know has no symbols to strip, only its code.
      }
    }
  }
  return [...marks].sort((a, b) => b.length - a.length);
}

/** The message for text that is not an amount; a provider's `messages.amount` replaces it. */
export const AMOUNT_MESSAGE = 'Must be an amount';

/** `s` without a leading `mark` (`front`) or a trailing one, and the space beside it; undefined when there is none. */
function without(s: string, marks: string[], front: boolean): string | undefined {
  const mark = marks.find(m => (front ? s.startsWith(m) : s.endsWith(m)));
  if (mark === undefined) return undefined;
  return (front ? s.slice(mark.length) : s.slice(0, -mark.length)).trim();
}

/** `s` with a currency mark at its start and at its end taken off, and the sign before, between or after them. */
function signedNumber(s: string, marks: string[]): {negative: boolean; number: string} {
  let negative = false;
  const sign = () => {
    if (negative || !s.startsWith('-')) return;
    negative = true;
    s = s.slice(1).trim();
  };
  sign();
  s = without(s, marks, true) ?? s;
  sign();
  s = without(s, marks, false) ?? s;
  return {negative, number: s};
}

/**
 * Whether `whole` is a whole part as `locale` itself writes it: plain digits, or the digits grouped exactly as the
 * locale groups them. Grouping a four-digit amount counts too, for locales that leave four digits ungrouped. Any
 * other grouping (en-US "12,34,567", en-IN "1,234,567") is refused rather than read as a different amount.
 */
function wholeAsWritten(whole: string, group: string, locale?: string): boolean {
  if (/^\d*$/.test(whole)) return true;
  const digits = whole.replaceAll(group, '');
  if (!/^\d+$/.test(digits)) return false;
  const written = (useGrouping: 'auto' | 'always') =>
    typed(new Intl.NumberFormat(locale, {useGrouping}).format(BigInt(digits)));
  return whole === asciiDigits(written('auto'), locale) || whole === asciiDigits(written('always'), locale);
}

/** Reads typed `text` as an amount of `currency` with `digits` minor-unit digits, in `locale`'s marks. Never throws. */
export function parseAmount(text: string, opts: {currency: string; digits: number; locale?: string}): Parsed {
  const {currency, digits, locale} = opts;
  const s = typed(text).trim();
  if (s === '') return {empty: true};
  const {negative, number} = signedNumber(s, currencyMarks(currency, locale));
  const {decimal, group} = numberMarks(locale);
  const [whole = '', fraction = '', ...rest] = asciiDigits(number, locale).split(decimal);
  const wholeRead = wholeAsWritten(whole, group, locale);
  if (rest.length > 0 || !wholeRead || !/^\d*$/.test(fraction) || !/\d/.test(whole + fraction))
    return {message: AMOUNT_MESSAGE};
  if (fraction.length > digits) {
    return {message: digits === 0 ? 'Must be a whole amount' : `Must have at most ${digits} decimal places`};
  }
  const minor = Number(whole.replaceAll(group, '') + fraction.padEnd(digits, '0'));
  if (!Number.isSafeInteger(minor)) return {message: AMOUNT_MESSAGE};
  return {minorUnits: negative && minor !== 0 ? -minor : minor};
}
