// @vitest-environment node
import {describe, expect, it} from 'vitest';
import {isEmptyValue, lookupKey, showBoolean, showDate, showDateTime, showList, showTime} from '../src/display';

// Current ICU puts U+202F (narrow no-break space) before AM/PM; both sides are normalised to a plain space.
const plain = (s: string | undefined) => s?.replace(/\s/g, ' ');
const NY = 'America/New_York';

describe('showDate', () => {
  it('shows a calendar day as that day in any zone', () => {
    for (const zone of ['Pacific/Honolulu', 'Asia/Tokyo', undefined]) {
      expect(showDate('2026-11-30', 'en-US', zone)).toBe('Nov 30, 2026');
    }
  });
  it('shows an instant as its day in the zone', () => {
    expect(showDate('2026-12-01T03:00:00Z', 'en-US', NY)).toBe('Nov 30, 2026');
  });
  it('shows a zone-less date and time as its own day', () => {
    expect(showDate('2026-11-30T09:30', 'en-US', 'Asia/Tokyo')).toBe('Nov 30, 2026');
  });
  it('leaves unreadable values to the caller', () => {
    expect(showDate('2026-02-30', 'en-US', NY)).toBeUndefined();
    expect(showDate('soon', 'en-US', NY)).toBeUndefined();
    expect(showDate(5, 'en-US', NY)).toBeUndefined();
  });
});

describe('showDateTime', () => {
  it('shows an instant in the zone', () => {
    expect(plain(showDateTime('2026-11-30T14:30:00Z', 'en-US', NY))).toBe('Nov 30, 2026, 9:30 AM');
    expect(plain(showDateTime('2026-11-30T15:30+01', 'en-US', NY))).toBe('Nov 30, 2026, 9:30 AM');
  });
  it('shows a zone-less wall time as it is', () => {
    expect(plain(showDateTime('2026-11-30T09:30', 'en-US', 'Asia/Tokyo'))).toBe('Nov 30, 2026, 9:30 AM');
  });
  it('does not read a date alone', () => {
    expect(showDateTime('2026-11-30', 'en-US', NY)).toBeUndefined();
    expect(showDateTime(5, 'en-US', NY)).toBeUndefined();
  });
});

describe('showTime', () => {
  it('reads HH:MM and HH:MM:SS', () => {
    expect(plain(showTime('16:30', 'en-US'))).toBe('4:30 PM');
    expect(plain(showTime('16:30:15', 'en-US'))).toBe('4:30 PM');
  });
  it('leaves anything else to the caller', () => {
    expect(showTime('24:00', 'en-US')).toBeUndefined();
    expect(showTime('7:30', 'en-US')).toBeUndefined();
    expect(showTime(1630, 'en-US')).toBeUndefined();
  });
});

describe('showList', () => {
  it('joins the shown items, skipping null and blank', () => {
    expect(showList(['a', null, '', 'b', 3])).toBe('a, b, 3');
  });
  it('leaves a non-array to the caller', () => {
    expect(showList('a')).toBeUndefined();
  });
});

describe('showBoolean', () => {
  const words = {yes: 'Sí', no: 'No'};
  it('shows true and false with the words', () => {
    expect(showBoolean(true, words)).toBe('Sí');
    expect(showBoolean(false, words)).toBe('No');
  });
  it('leaves anything else to the caller', () => {
    expect(showBoolean('true', words)).toBeUndefined();
  });
});

describe('isEmptyValue', () => {
  it('is true for nothing, blank, empty lists and non-finite numbers', () => {
    for (const v of [null, undefined, '', [], [null, ''], NaN, Infinity]) expect(isEmptyValue(v)).toBe(true);
  });
  it('is false for real values', () => {
    for (const v of [0, false, ' x', ['a'], {}]) expect(isEmptyValue(v)).toBe(false);
  });
});

describe('lookupKey', () => {
  it('is the string form of a string, number or boolean', () => {
    expect(lookupKey('a')).toBe('a');
    expect(lookupKey(true)).toBe('true');
    expect(lookupKey(3)).toBe('3');
    expect(lookupKey({})).toBeUndefined();
    expect(lookupKey(null)).toBeUndefined();
  });
});
