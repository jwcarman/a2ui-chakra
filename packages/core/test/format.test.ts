import {describe, expect, it} from 'vitest';
import {axisLabel, createFormatter} from '../src/format';
import type {NumberFormat} from '../src/format';

describe('createFormatter', () => {
  const us = createFormatter({locale: 'en-US', currency: 'USD'});

  it('formats en-US numbers', () => {
    expect(us.format(1234.4, 'int')).toBe('1,234');
    expect(us.format(1234.4, 'currency')).toBe('$1,234');
    expect(us.format(0.084, 'pct')).toBe('8.4%');
    expect(us.format(6.12, 'decimal1')).toBe('6.1');
  });

  it('passes non-numbers through', () => {
    expect(us.format('n/a', 'int')).toBe('n/a');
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

  it('honours locale and currency', () => {
    expect(createFormatter({locale: 'en-GB', currency: 'GBP'}).format(1234, 'currency')).toBe('£1,234');
    expect(createFormatter({locale: 'de-DE', currency: 'EUR'}).format(1234, 'currency')).toBe('1.234 €');
  });

  it('nice() rounds for display', () => {
    expect(us.nice(1234.56, '$')).toBe('$1,235');
    expect(us.nice(8.44, '', '%')).toBe('8.4%');
  });
});

describe('axisLabel', () => {
  it('shortens time labels', () => {
    expect(axisLabel('2025-03')).toBe('Mar 25');
    expect(axisLabel('2025-Q2')).toBe('Q2 25');
    expect(axisLabel('2025-03-07')).toBe('Mar 7');
    expect(axisLabel('other')).toBe('other');
  });
});
