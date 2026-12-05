import {describe, expect, it} from 'vitest';
import {axisLabel, createFormatter} from '../src/format';
import type {NumberFormat} from '../src/format';

describe('createFormatter', () => {
  const us = createFormatter({locale: 'en-US', currency: 'USD'});

  it('passes non-numbers through', () => {
    expect(us.format('n/a', 'integer')).toBe('n/a');
    expect(us.format(null)).toBe('');
    expect(us.format(1234.5)).toBe('1234.5');
  });

  it('formats the five catalog formats', () => {
    expect(us.format(0.25, 'percent')).toBe('25%');
    expect(us.format(0.084, 'percent')).toBe('8.4%');
    expect(us.format(1234.567, 'decimal')).toBe('1,234.57');
    expect(us.format(1234, 'currency')).toBe('$1,234');
    expect(us.format(1234567, 'compact')).toBe('1.2M');
    expect(us.format(1234.4, 'integer')).toBe('1,234');
  });

  it('treats an unknown or inherited format name as plain text', () => {
    expect(us.format(5, 'toString' as NumberFormat)).toBe('5');
    expect(us.format(5, 'nope' as NumberFormat)).toBe('5');
  });

  it('knows only the five catalog formats: the 0.1 names int, pct and decimal1 are gone', () => {
    for (const old of ['int', 'pct', 'decimal1']) expect(us.format(0.084, old as NumberFormat), old).toBe('0.084');
  });

  it('has only format(): the unused nice() is gone', () => {
    expect(Object.keys(us)).toEqual(['format']);
  });

  it('honours locale and currency', () => {
    expect(createFormatter({locale: 'en-GB', currency: 'GBP'}).format(1234, 'currency')).toBe('£1,234');
    expect(createFormatter({locale: 'de-DE', currency: 'EUR'}).format(1234, 'currency')).toBe('1.234 €');
  });
});

describe('currency and money', () => {
  const us = createFormatter({locale: 'en-US', currency: 'USD'});
  const plain = (s: string) => s.replace(/[\u00a0\u202f]/g, ' ');

  it('shows cents when there are some and none when there are not', () => {
    expect(us.format(1234.56, 'currency')).toBe('$1,234.56');
    expect(us.format(1234.5, 'currency')).toBe('$1,234.50');
    expect(us.format(1235, 'currency')).toBe('$1,235');
  });

  it("formats money in the currency's own digits", () => {
    const de = createFormatter({locale: 'de-DE', currency: 'USD'});
    expect(plain(de.format({minorUnits: 15050, currency: 'EUR'}, 'money'))).toBe('150,50 €');
  });

  it('honours currencyDigits overrides', () => {
    const f = createFormatter({locale: 'en-US', currency: 'USD', currencyDigits: {HUF: 2}});
    expect(plain(f.format({minorUnits: 15050, currency: 'HUF'}, 'money'))).toContain('150.50');
  });

  it('shows a phone number the North American way, and email and url as text', () => {
    expect(us.format('+16145550142', 'phone')).toBe('(614) 555-0142');
    expect(us.format('a@b.com', 'email')).toBe('a@b.com');
    expect(us.format('https://x.io', 'url')).toBe('https://x.io');
  });
});

describe('axisLabel', () => {
  it('shortens time labels', () => {
    expect(axisLabel('2025-03')).toBe('Mar 25');
    expect(axisLabel('2025-Q2')).toBe('Q2 25');
    expect(axisLabel('2025-03-07')).toBe('Mar 7');
    expect(axisLabel('other')).toBe('other');
  });

  it('covers the first and last month, and drops a leading zero from the day', () => {
    expect(axisLabel('2025-01')).toBe('Jan 25');
    expect(axisLabel('2025-12')).toBe('Dec 25');
    expect(axisLabel('2025-Q1')).toBe('Q1 25');
    expect(axisLabel('2025-Q4')).toBe('Q4 25');
    expect(axisLabel('2025-01-01')).toBe('Jan 1');
    expect(axisLabel('2025-12-31')).toBe('Dec 31');
  });

  it.each([
    '2025-00',
    '2025-13',
    '2025-Q0',
    '2025-Q5',
    '2025-00-07',
    '2025-13-07',
    'x2025-03',
    '2025-03x',
    'x2025-Q2',
    '2025-Q2x',
    'x2025-03-07',
    '2025-03-07x',
    '25-03',
  ])('shows %s as is: it is not a month, quarter or day', label => {
    expect(axisLabel(label)).toBe(label);
  });

  it('shows a number as its text', () => {
    expect(axisLabel(2025)).toBe('2025');
  });
});
