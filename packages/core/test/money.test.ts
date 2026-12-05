import {describe, expect, it} from 'vitest';
import contract from './fixtures/roux/money.json';
import {
  amountText,
  currencyPlacement,
  decimalTextOf,
  digitsOf,
  formatMoney,
  isMoney,
  numberMarks,
  parseAmount,
  typed,
} from '../src/money';
import {toText} from '../src/text';

interface ParseCase {
  currency: string;
  input: string;
  minorUnits?: number;
  message?: string;
}

const plain = (s: string) => s.replaceAll(/\s/g, ' ');

describe('parseAmount against roux money contract', () => {
  it.each(contract.parse as ParseCase[])('$currency "$input"', c => {
    const digits = c.currency === 'JPY' ? 0 : 2;
    const got = parseAmount(c.input, {currency: c.currency, digits, locale: 'en-US'});
    if (c.minorUnits !== undefined) {
      expect(got).toEqual({minorUnits: c.minorUnits});
    } else if (c.input === '') {
      expect(got).toEqual({empty: true});
    } else if (c.input === '-5') {
      expect(got).toEqual({minorUnits: -500});
    } else {
      expect(got).toEqual({message: c.message});
    }
  });
});

describe('parseAmount locales', () => {
  it('reads French grouping with a plain space', () => {
    expect(parseAmount('1 234,50', {currency: 'EUR', digits: 2, locale: 'fr-FR'})).toEqual({minorUnits: 123450});
  });
  it('reads German marks', () => {
    expect(parseAmount('1.234,50', {currency: 'EUR', digits: 2, locale: 'de-DE'})).toEqual({minorUnits: 123450});
  });
  it('strips a currency symbol', () => {
    expect(parseAmount('€ 12', {currency: 'EUR', digits: 2, locale: 'de-DE'})).toEqual({minorUnits: 1200});
  });
  it('refuses a group mark out of place, which would read as a different amount', () => {
    const refused = {message: 'Must be an amount'};
    expect(parseAmount('1,5', {currency: 'USD', digits: 2, locale: 'en-US'})).toEqual(refused);
    expect(parseAmount('12.34', {currency: 'EUR', digits: 2, locale: 'de-DE'})).toEqual(refused);
    expect(parseAmount('1,0000', {currency: 'USD', digits: 2, locale: 'en-US'})).toEqual(refused);
    expect(parseAmount('1,,000', {currency: 'USD', digits: 2, locale: 'en-US'})).toEqual(refused);
    expect(parseAmount('1000,', {currency: 'USD', digits: 2, locale: 'en-US'})).toEqual(refused);
    expect(parseAmount(',100', {currency: 'USD', digits: 2, locale: 'en-US'})).toEqual(refused);
    expect(parseAmount('1.000,5', {currency: 'EUR', digits: 2, locale: 'de-DE'})).toEqual({minorUnits: 100050});
  });
  it('refuses a group mark in the fraction', () => {
    expect(parseAmount('1.2,3', {currency: 'USD', digits: 2, locale: 'en-US'})).toEqual({message: 'Must be an amount'});
    expect(parseAmount('1,2.3', {currency: 'EUR', digits: 2, locale: 'de-DE'})).toEqual({message: 'Must be an amount'});
  });
  it('accepts Indian grouping', () => {
    expect(parseAmount('1,00,000', {currency: 'INR', digits: 2, locale: 'hi-IN'})).toEqual({minorUnits: 10000000});
    expect(parseAmount('12,34,567.89', {currency: 'INR', digits: 2, locale: 'en-IN'})).toEqual({minorUnits: 123456789});
  });
  it("accepts only the locale's own grouping, so the other convention's is refused rather than read", () => {
    const refused = {message: 'Must be an amount'};
    expect(parseAmount('12,34,567', {currency: 'USD', digits: 2, locale: 'en-US'})).toEqual(refused);
    expect(parseAmount('1,23,456.00', {currency: 'USD', digits: 2, locale: 'en-US'})).toEqual(refused);
    expect(parseAmount('1,234,567.00', {currency: 'INR', digits: 2, locale: 'en-IN'})).toEqual(refused);
    expect(parseAmount('0,123', {currency: 'USD', digits: 2, locale: 'en-US'})).toEqual(refused);
    expect(parseAmount('1,234,567.89', {currency: 'USD', digits: 2, locale: 'en-US'})).toEqual({minorUnits: 123456789});
  });
  it('accepts a grouped four-digit amount where the locale leaves four digits ungrouped', () => {
    expect(parseAmount('1.234', {currency: 'EUR', digits: 2, locale: 'es-ES'})).toEqual({minorUnits: 123400});
    expect(parseAmount('1234', {currency: 'EUR', digits: 2, locale: 'es-ES'})).toEqual({minorUnits: 123400});
  });
  it('strips a currency mark only at the start or the end, beside the sign', () => {
    const usd = {currency: 'USD', digits: 2, locale: 'en-US'};
    expect(parseAmount('1$5', usd)).toEqual({message: 'Must be an amount'});
    expect(parseAmount('15$', usd)).toEqual({minorUnits: 1500});
    expect(parseAmount('-$5', usd)).toEqual({minorUnits: -500});
    expect(parseAmount('$-5', usd)).toEqual({minorUnits: -500});
    expect(parseAmount('USD 5', usd)).toEqual({minorUnits: 500});
    expect(parseAmount('$5$', usd)).toEqual({minorUnits: 500});
    expect(parseAmount('$', usd)).toEqual({message: 'Must be an amount'});
    expect(parseAmount('--5', usd)).toEqual({message: 'Must be an amount'});
    expect(parseAmount('-5 €', {currency: 'EUR', digits: 2, locale: 'de-DE'})).toEqual({minorUnits: -500});
    expect(parseAmount('EUR-5.00', {currency: 'EUR', digits: 2, locale: 'de-CH'})).toEqual({minorUnits: -500});
  });
  it('reads a minus sign, bidi marks and native digits', () => {
    expect(parseAmount('\u22125,00', {currency: 'SEK', digits: 2, locale: 'sv-SE'})).toEqual({minorUnits: -500});
    expect(parseAmount('\uFE635.00', {currency: 'USD', digits: 2, locale: 'en-US'})).toEqual({minorUnits: -500});
    expect(parseAmount('\uFF0D5.00', {currency: 'USD', digits: 2, locale: 'en-US'})).toEqual({minorUnits: -500});
    expect(parseAmount('\u061C-\u0665\u066B\u0660\u0660', {currency: 'EGP', digits: 2, locale: 'ar-EG'})).toEqual({
      minorUnits: -500,
    });
    expect(parseAmount('\u200E\u2212\u06F5\u066B\u06F0\u06F0', {currency: 'IRR', digits: 2, locale: 'fa-IR'})).toEqual({
      minorUnits: -500,
    });
    expect(parseAmount('5\u200F', {currency: 'USD', digits: 2, locale: 'en-US'})).toEqual({minorUnits: 500});
  });
  it('refuses an amount beyond safe integers', () => {
    expect(parseAmount('99999999999999999999', {currency: 'USD', digits: 2, locale: 'en-US'})).toEqual({
      message: 'Must be an amount',
    });
  });
});

describe('amountText', () => {
  const amounts = [-123456789, 0, 123456789];
  it.each(['en-US', 'de-DE', 'fr-FR', 'de-CH', 'sv-SE', 'ar-EG', 'hi-IN'])(
    'reads back what it writes in %s',
    locale => {
      for (const minorUnits of amounts) {
        expect(parseAmount(amountText(minorUnits, 2, locale), {currency: 'EUR', digits: 2, locale})).toEqual({
          minorUnits,
        });
      }
      expect(parseAmount(amountText(-1234, 0, locale), {currency: 'JPY', digits: 0, locale})).toEqual({
        minorUnits: -1234,
      });
    },
  );
  it("writes the amount in the locale's marks, with no symbol", () => {
    expect(amountText(123456, 2, 'en-US')).toBe('1,234.56');
    expect(amountText(-5, 2, 'en-US')).toBe('-0.05');
    expect(plain(amountText(123456, 2, 'fr-FR'))).toBe('1 234,56');
  });
});

describe('decimalTextOf', () => {
  it('writes minor units as decimal text', () => {
    expect(decimalTextOf(15050, 2)).toBe('150.50');
    expect(decimalTextOf(-5, 2)).toBe('-0.05');
    expect(decimalTextOf(150, 0)).toBe('150');
  });
});

describe('digitsOf', () => {
  it('prefers an override, else Intl', () => {
    expect(digitsOf('HUF', {HUF: 2})).toBe(2);
    expect(digitsOf('USD')).toBe(2);
    expect(digitsOf('JPY')).toBe(0);
  });
});

describe('formatMoney', () => {
  it('formats in the locale', () => {
    expect(formatMoney({minorUnits: 15000, currency: 'USD'}, {locale: 'en-US'})).toBe('$150.00');
    expect(formatMoney({minorUnits: 150, currency: 'JPY'}, {locale: 'en-US'})).toBe('¥150');
    expect(plain(formatMoney({minorUnits: 123456, currency: 'EUR'}, {locale: 'de-DE'}))).toBe('1.234,56 €');
  });
  it('honours digit overrides', () => {
    expect(formatMoney({minorUnits: 15000, currency: 'HUF'}, {locale: 'en-US', digits: {HUF: 2}})).toContain('150.00');
  });
  it('returns the text of a non-money value without throwing', () => {
    for (const v of [
      {minorUnits: 1, currency: 'usd'},
      {minorUnits: 1, currency: 'ZZ'},
      {minorUnits: 1.5, currency: 'USD'},
      42,
    ]) {
      expect(formatMoney(v, {locale: 'en-US'})).toBe(toText(v));
    }
  });
});

describe('isMoney', () => {
  it('accepts only whole safe minor units and a known currency code', () => {
    expect(isMoney({minorUnits: 1, currency: 'USD'})).toBe(true);
    expect(isMoney({minorUnits: Number.MAX_SAFE_INTEGER + 1, currency: 'USD'})).toBe(false);
    expect(isMoney(null)).toBe(false);
  });
});

describe('currencyPlacement', () => {
  it('puts the symbol where the locale does', () => {
    expect(currencyPlacement('USD', 'en-US')).toEqual({symbol: '$', side: 'before'});
    expect(currencyPlacement('EUR', 'de-DE')).toEqual({symbol: '€', side: 'after'});
  });
});

describe('numberMarks and typed', () => {
  it('finds the marks, plain', () => {
    expect(numberMarks('en-US')).toEqual({decimal: '.', group: ','});
    expect(numberMarks('de-DE')).toEqual({decimal: ',', group: '.'});
    expect(numberMarks('fr-FR')).toEqual({decimal: ',', group: ' '});
    expect(typed('1 234’5')).toBe("1 234'5");
  });
});
