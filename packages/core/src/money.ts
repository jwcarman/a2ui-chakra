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

/** `v` as money in `locale` (`$150.00`, `¥150`, `1.234,56 €`), or its plain text when it is not money. */
export function formatMoney(v: unknown, opts: {locale?: string; digits?: Record<string, number>}): string {
  if (!isMoney(v)) return toText(v);
  try {
    const digits = digitsOf(v.currency, opts.digits);
    // A decimal string, not a number, so no amount passes through floating point on its way out.
    return new Intl.NumberFormat(opts.locale, {
      style: 'currency',
      currency: v.currency,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(decimalTextOf(v.minorUnits, digits) as unknown as number);
  } catch {
    return toText(v);
  }
}

/** Text as a person types it: any space a plain one, any apostrophe a straight one. */
export function typed(text: string): string {
  return text.replaceAll(/\s/g, ' ').replaceAll('’', "'");
}

/** The decimal mark and thousands separator `locale` writes numbers with, as `typed` makes them. */
export function numberMarks(locale?: string): {decimal: string; group: string} {
  const format = new Intl.NumberFormat(locale);
  // 10000 because some locales group only past four digits.
  return {decimal: typed(format.format(1.5).charAt(1)), group: typed(format.format(10000).charAt(2))};
}

/** The currency's narrow symbol and the side of the amount `locale` writes it on. */
export function currencyPlacement(currency: string, locale?: string): {symbol: string; side: 'before' | 'after'} {
  const parts = new Intl.NumberFormat(locale, {style: 'currency', currency, currencyDisplay: 'narrowSymbol'}).formatToParts(1);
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

/** Reads typed `text` as an amount of `currency` with `digits` minor-unit digits, in `locale`'s marks. Never throws. */
export function parseAmount(text: string, opts: {currency: string; digits: number; locale?: string}): Parsed {
  const {currency, digits, locale} = opts;
  let s = typed(text).trim();
  if (s === '') return {empty: true};
  for (const mark of currencyMarks(currency, locale)) s = s.replaceAll(mark, '');
  const {decimal, group} = numberMarks(locale);
  s = s.trim().replaceAll(group, '');
  if (decimal !== '.') s = s.replaceAll(decimal, '.');
  if (!/^-?\d*(\.\d*)?$/.test(s) || !/\d/.test(s)) return {message: AMOUNT_MESSAGE};
  const negative = s.startsWith('-');
  const [whole, fraction = ''] = (negative ? s.slice(1) : s).split('.');
  if (fraction.length > digits) {
    return {message: digits === 0 ? 'Must be a whole amount' : `Must have at most ${digits} decimal places`};
  }
  const minor = Number(whole + fraction.padEnd(digits, '0'));
  if (!Number.isSafeInteger(minor)) return {message: AMOUNT_MESSAGE};
  return {minorUnits: negative && minor !== 0 ? -minor : minor};
}
