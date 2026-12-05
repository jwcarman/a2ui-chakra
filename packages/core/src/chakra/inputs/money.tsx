import {useState} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {Input, InputGroup} from '@chakra-ui/react';
import {MoneyInputApi} from '../../catalog/chakra/inputs';
import {AMOUNT_MESSAGE, currencyPlacement, decimalTextOf, digitsOf, formatMoney, isMoney, parseAmount} from '../../money';
import type {Money} from '../../money';
import {toText} from '../../text';
import {useA2uiTheme} from '../../theme';
import {InputShell, useDisabled, useInputValue} from '../shells';
import type {ViewProps} from '../view';
import {refAs} from './shared';

/** A currency code Intl takes; anything else makes Intl throw, so it is never handed one. */
const isCode = (v: unknown): v is string => typeof v === 'string' && /^[A-Z]{3}$/.test(v);

/** `minorUnits` with `digits` fraction digits in `locale`'s marks (`150.50`, `1.234,56`), with no symbol. */
function amountText(minorUnits: number, digits: number, locale: string | undefined): string {
  // A decimal string, not a number, so no amount passes through floating point on its way to the screen.
  return new Intl.NumberFormat(locale, {minimumFractionDigits: digits, maximumFractionDigits: digits}).format(decimalTextOf(minorUnits, digits) as unknown as number);
}

/** What the field shows for a bound value: an amount, the raw minor units of one whose currency is not a code, or its text. */
function shownText(value: unknown, locale: string | undefined, overrides: Record<string, number> | undefined): string {
  if (isMoney(value)) return amountText(value.minorUnits, digitsOf(value.currency, overrides), locale);
  if (value != null && typeof value === 'object' && typeof (value as {minorUnits?: unknown}).minorUnits === 'number') return String((value as {minorUnits: number}).minorUnits);
  return toText(value);
}

/** One key per bound value, so the field can tell its own write's echo from a new value. */
const keyOf = (value: unknown): string => (isMoney(value) ? `${value.minorUnits} ${value.currency}` : JSON.stringify(value ?? null));

/**
 * An amount of money. Writes `{minorUnits, currency}` while the text is an amount, keeping the text as typed until the
 * field is left, and null while it is empty or not an amount. The currency is the bound value's, else the last one the
 * field held, else the `currency` prop, else the app's.
 */
export const MoneyInputView = ({props, accessibilityRef, validationErrorsRef}: ViewProps<typeof MoneyInputApi>) => {
  const disabled = useDisabled(props.disabled);
  const {locale, currency: appCurrency, currencyDigits, messages} = useA2uiTheme();
  const {value, write} = useInputValue(props);
  const bound = isMoney(value) ? value.currency : undefined;
  const key = keyOf(value);
  // The text typed stays on screen ("150.", "1.5") while what it reads as is written; a new value from the data model
  // replaces it. `written` is the key of the value the field last wrote itself, so that echo is not mistaken for a new
  // value. `remembered` keeps the last currency the field held, so an emptied EUR field still types EUR.
  const [text, setText] = useState(() => shownText(value, locale, currencyDigits));
  const [seen, setSeen] = useState(key);
  const [written, setWritten] = useState<string | undefined>(undefined);
  const [remembered, setRemembered] = useState(bound);
  if (seen !== key) {
    setSeen(key);
    if (bound !== undefined) setRemembered(bound);
    if (written !== key) {
      setText(shownText(value, locale, currencyDigits));
      setWritten(key);
    }
  }
  const currency = [bound, remembered, props.currency, appCurrency].find(isCode);
  // With no currency code anywhere (a misconfigured app) nothing can be read or written: the field shows its text only.
  const off = disabled ?? (currency === undefined ? true : undefined);
  const digits = currency === undefined ? 0 : digitsOf(currency, currencyDigits);
  const parsed = currency === undefined ? undefined : parseAmount(text, {currency, digits, locale});
  const parseError = parsed !== undefined && 'message' in parsed ? (parsed.message === AMOUNT_MESSAGE ? (messages?.amount ?? AMOUNT_MESSAGE) : parsed.message) : undefined;
  const asMoney = (minorUnits: number) => formatMoney({minorUnits, currency}, {locale, digits: currencyDigits});
  let rangeError: string | undefined;
  if (parsed !== undefined && 'minorUnits' in parsed) {
    const {min, max} = props;
    if (min !== undefined && parsed.minorUnits < min) rangeError = min === 0 ? 'Must not be negative' : `Must be at least ${asMoney(min)}`;
    else if (max !== undefined && parsed.minorUnits > max) rangeError = `Must be at most ${asMoney(max)}`;
  }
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
    <InputShell {...props} accessibilityRef={accessibilityRef} validationErrorsRef={validationErrorsRef} parseError={parseError} builtInError={rangeError}>
      {ref => (
        <InputGroup startElement={placement?.side === 'before' ? symbol : undefined} endElement={placement?.side === 'after' ? symbol : undefined}>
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
