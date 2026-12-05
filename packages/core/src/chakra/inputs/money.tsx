import {useState} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {Input, InputGroup} from '@chakra-ui/react';
import {MoneyInputApi} from '../../catalog/chakra/inputs';
import {AMOUNT_MESSAGE, amountText, currencyPlacement, digitsOf, formatMoney, isMoney, parseAmount} from '../../money';
import type {Money, Parsed} from '../../money';
import {toText} from '../../text';
import {useA2uiTheme} from '../../theme';
import {InputShell, useDisabled, useInputValue} from '../shells';
import type {ViewProps} from '../view';
import {refAs} from './shared';

/** A currency code Intl takes; anything else makes Intl throw, so it is never handed one. */
const isCode = (v: unknown): v is string => typeof v === 'string' && /^[A-Z]{3}$/.test(v);

/** What the field shows for a bound value: an amount, or the text of a value that is not money (JSON for an object). */
function shownText(value: unknown, locale: string | undefined, overrides: Record<string, number> | undefined): string {
  if (isMoney(value)) return amountText(value.minorUnits, digitsOf(value.currency, overrides), locale);
  return toText(value);
}

/**
 * Whether the bound value is something other than money or nothing (`15050`, a lowercase currency). Its minor units are
 * never read as an amount, which would be off by the currency's digits; the field asks for an amount instead.
 */
const notMoney = (value: unknown): boolean => value != null && value !== '' && !isMoney(value);

/**
 * What the field's text reads as: nothing with no currency to read it in, the amount message for a bound value that is
 * not money (until the user types, it reads as no amount and holds the Form), else the text parsed as an amount.
 */
function readText(
  value: unknown,
  text: string,
  currency: string | undefined,
  digits: number,
  locale?: string,
): Parsed | undefined {
  if (currency === undefined) return undefined;
  if (notMoney(value)) return {message: AMOUNT_MESSAGE};
  return parseAmount(text, {currency, digits, locale});
}

/** The message for text that is not an amount: the app's own for the amount message, else the parser's. */
function parseErrorOf(parsed: Parsed | undefined, amountMessage: string | undefined): string | undefined {
  if (parsed === undefined || !('message' in parsed)) return undefined;
  return parsed.message === AMOUNT_MESSAGE ? (amountMessage ?? AMOUNT_MESSAGE) : parsed.message;
}

/** The message for an amount outside `min`..`max` (both in minor units), shown as money. */
function rangeErrorOf(
  parsed: Parsed | undefined,
  {min, max}: {min?: number; max?: number},
  asMoney: (minorUnits: number) => string,
): string | undefined {
  if (parsed === undefined || !('minorUnits' in parsed)) return undefined;
  if (min !== undefined && parsed.minorUnits < min)
    return min === 0 ? 'Must not be negative' : `Must be at least ${asMoney(min)}`;
  if (max !== undefined && parsed.minorUnits > max) return `Must be at most ${asMoney(max)}`;
  return undefined;
}

/**
 * The text on screen and the field's own currency. The text typed stays ("150.", "1.5") while what it reads as is
 * written; a new value from the data model replaces it. `written` is the key of the value the field last wrote itself,
 * so that echo is not mistaken for a new value. `remembered` keeps the last currency the field held, so an emptied EUR
 * field still types EUR.
 */
function useMoneyText(value: unknown, locale: string | undefined, overrides: Record<string, number> | undefined) {
  const bound = isMoney(value) ? value.currency : undefined;
  const key = keyOf(value);
  const [text, setText] = useState(() => shownText(value, locale, overrides));
  const [seen, setSeen] = useState(key);
  const [written, setWritten] = useState<string | undefined>(undefined);
  const [remembered, setRemembered] = useState(bound);
  if (seen !== key) {
    setSeen(key);
    if (bound !== undefined) setRemembered(bound);
    if (written !== key) {
      setText(shownText(value, locale, overrides));
      setWritten(key);
    }
  }
  return {key, bound, remembered, text, setText, setWritten};
}

/** One key per bound value, so the field can tell its own write's echo from a new value. */
const keyOf = (value: unknown): string =>
  isMoney(value) ? `${value.minorUnits} ${value.currency}` : JSON.stringify(value ?? null);

/**
 * An amount of money. Writes `{minorUnits, currency}` while the text is an amount, keeping the text as typed until the
 * field is left, and null while it is empty or not an amount. The currency is the bound value's, else the last one the
 * field held, else the `currency` prop, else the app's.
 */
export const MoneyInputView = ({props, accessibilityRef, validationErrorsRef}: ViewProps<typeof MoneyInputApi>) => {
  const disabled = useDisabled(props.disabled);
  const {locale, currency: appCurrency, currencyDigits, messages} = useA2uiTheme();
  const {value, write} = useInputValue(props);
  const {key, bound, remembered, text, setText, setWritten} = useMoneyText(value, locale, currencyDigits);
  const currency = [bound, remembered, props.currency, appCurrency].find(isCode);
  // With no currency code anywhere (a misconfigured app) nothing can be read or written: the field shows its text only.
  const off = disabled ?? (currency === undefined ? true : undefined);
  const digits = currency === undefined ? 0 : digitsOf(currency, currencyDigits);
  const parsed = readText(value, text, currency, digits, locale);
  const parseError = parseErrorOf(parsed, messages?.amount);
  const asMoney = (minorUnits: number) => formatMoney({minorUnits, currency}, {locale, digits: currencyDigits});
  const rangeError = rangeErrorOf(parsed, props, asMoney);
  const placement = currency === undefined ? undefined : currencyPlacement(currency, locale);

  const onChange = (next: string) => {
    setText(next);
    if (currency === undefined) return;
    const read = parseAmount(next, {currency, digits, locale});
    const money: Money | null = 'minorUnits' in read ? {minorUnits: read.minorUnits, currency} : null;
    const nextKey = keyOf(money);
    setWritten(nextKey);
    if (nextKey !== key) write(money); // "150." reads as the 15000 already written, so it sends nothing
  };
  // On leaving, an amount shows in the locale's display ("150.5" becomes "150.50"); text that is not one stays as typed.
  const onBlur = () => {
    if (parsed !== undefined && 'minorUnits' in parsed) setText(amountText(parsed.minorUnits, digits, locale));
  };
  const symbol = placement?.symbol;
  return (
    <InputShell
      {...props}
      accessibilityRef={accessibilityRef}
      validationErrorsRef={validationErrorsRef}
      parseError={parseError}
      builtInError={rangeError}
    >
      {ref => (
        <InputGroup
          startElement={placement?.side === 'before' ? symbol : undefined}
          endElement={placement?.side === 'after' ? symbol : undefined}
        >
          <Input
            ref={refAs(ref)}
            value={text}
            inputMode="decimal"
            disabled={off}
            onChange={e => onChange(e.target.value)}
            onBlur={onBlur}
          />
        </InputGroup>
      )}
    </InputShell>
  );
};

export const ChakraMoneyInput = createComponentImplementation(MoneyInputApi, MoneyInputView);
