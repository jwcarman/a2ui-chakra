// @vitest-environment node
import {describe, expect, it} from 'vitest';
import {assertTimeZone, instantOf, wallTime} from '../src/zone';

// The transition dates below were read from this Node's ICU with Intl.DateTimeFormat#formatToParts:
// America/New_York 2026-03-08 02:00 -> 03:00 and 2026-11-01 02:00 -> 01:00;
// Australia/Lord_Howe 2026-04-05 02:00 -> 01:30 and 2026-10-04 02:00 -> 02:30;
// America/Havana 2026-03-08 00:00 -> 01:00 (a gap at midnight).
const NY = 'America/New_York';
const LORD_HOWE = 'Australia/Lord_Howe';
const HAVANA = 'America/Havana';

describe('wallTime', () => {
  it('shows an instant as the wall time in the zone, whatever offset it was written with', () => {
    expect(wallTime('2026-11-30T14:30:00.000Z', NY)).toBe('2026-11-30T09:30');
    expect(wallTime('2026-11-30T15:30:00+01:00', NY)).toBe('2026-11-30T09:30');
    expect(wallTime('2026-11-30T15:30+0100', NY)).toBe('2026-11-30T09:30');
    expect(wallTime('2026-11-30T15:30+01', NY)).toBe('2026-11-30T09:30');
    expect(wallTime('2026-11-30T09:00:59.999-05:30', NY)).toBe('2026-11-30T09:30');
  });

  it('keeps a zone-less value as the wall time it already is, to the minute', () => {
    expect(wallTime('2026-11-30T09:30', NY)).toBe('2026-11-30T09:30');
    expect(wallTime('2026-11-30T09:30:45', NY)).toBe('2026-11-30T09:30');
  });

  it('is blank for anything else', () => {
    expect(wallTime('soon', NY)).toBe('');
    expect(wallTime('2026-11-30', NY)).toBe('');
    expect(wallTime('', NY)).toBe('');
    expect(wallTime('2026-13-45T25:99:00Z', NY)).toBe('');
    expect(wallTime('2026-11-30T15:30+1', NY)).toBe('');
    expect(wallTime('2026-11-30T15:30+01:00:00', NY)).toBe('');
  });

  it('shows the later of two repeated wall times as the same wall time', () => {
    expect(wallTime('2026-11-01T06:30:00.000Z', NY)).toBe('2026-11-01T01:30');
    expect(wallTime('2026-04-04T15:15:00.000Z', LORD_HOWE)).toBe('2026-04-05T01:45');
  });

  it("uses the browser's zone when none is given", () => {
    const instant = '2026-06-15T12:00:00.000Z';
    expect(instantOf(wallTime(instant))).toBe(instant);
  });
});

describe('instantOf', () => {
  it('reads a wall time in the zone as a UTC instant', () => {
    expect(instantOf('2026-11-30T09:30', NY)).toBe('2026-11-30T14:30:00.000Z');
  });

  it('moves a wall time that does not exist forward by the gap', () => {
    // 02:30 is skipped on 2026-03-08; it becomes 03:30 EDT.
    expect(instantOf('2026-03-08T02:30', NY)).toBe('2026-03-08T07:30:00.000Z');
    // Lord Howe skips 02:00-02:30 on 2026-10-04; 02:15 becomes 02:45 at +11:00.
    expect(instantOf('2026-10-04T02:15', LORD_HOWE)).toBe('2026-10-03T15:45:00.000Z');
    expect(wallTime('2026-10-03T15:45:00.000Z', LORD_HOWE)).toBe('2026-10-04T02:45');
  });

  it('takes the earlier instant of a wall time that occurs twice', () => {
    // 01:30 on 2026-11-01 happens in EDT, then again in EST; the EDT one is earlier.
    expect(instantOf('2026-11-01T01:30', NY)).toBe('2026-11-01T05:30:00.000Z');
    // Lord Howe repeats 01:30-02:00 on 2026-04-05; 01:45 at +11:00 comes before 01:45 at +10:30.
    expect(instantOf('2026-04-05T01:45', LORD_HOWE)).toBe('2026-04-04T14:45:00.000Z');
  });

  it('moves a wall time in a gap at midnight forward into the same day', () => {
    // Havana skips 00:00-01:00 on 2026-03-08; 00:15 becomes 01:15 at -04:00.
    expect(instantOf('2026-03-08T00:15', HAVANA)).toBe('2026-03-08T05:15:00.000Z');
    expect(wallTime('2026-03-08T05:15:00.000Z', HAVANA)).toBe('2026-03-08T01:15');
  });

  it('is undefined for anything that is not a wall time', () => {
    expect(instantOf('', NY)).toBeUndefined();
    expect(instantOf('soon', NY)).toBeUndefined();
    expect(instantOf('2026-02-30T10:00', NY)).toBeUndefined();
    expect(instantOf('2026-11-30T14:30:00.000Z', NY)).toBeUndefined();
  });
});

describe('assertTimeZone', () => {
  it('accepts an IANA name and throws a RangeError naming one it does not know', () => {
    expect(() => assertTimeZone(NY)).not.toThrow();
    expect(() => assertTimeZone('Mars/Olympus')).toThrow(RangeError);
    expect(() => assertTimeZone('Mars/Olympus')).toThrow('Mars/Olympus');
  });
});
