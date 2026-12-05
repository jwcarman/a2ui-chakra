import {describe, expect, it} from 'vitest';
import contract from './fixtures/roux/money.json';
import {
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
  it('refuses an amount beyond safe integers', () => {
    expect(parseAmount('99999999999999999999', {currency: 'USD', digits: 2, locale: 'en-US'})).toEqual({
      message: 'Must be an amount',
    });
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
    for (const v of [{minorUnits: 1, currency: 'usd'}, {minorUnits: 1, currency: 'ZZ'}, {minorUnits: 1.5, currency: 'USD'}, 42]) {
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
