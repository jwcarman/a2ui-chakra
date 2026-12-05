// Wall times in an IANA time zone, without Temporal: the zone's offset at an instant comes from Intl.

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/** A wall time with no zone: `YYYY-MM-DDTHH:MM`, optionally with seconds and a fraction. */
const WALL = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/;
/** The zone of an ISO 8601 date and time: `Z`, or an offset `±HH`, `±HHMM` or `±HH:MM`. */
const OFFSET = /(?:Z|([+-])(\d{2})(?::?(\d{2}))?)$/i;

/** Throws a RangeError naming `timeZone` when Intl does not know it. */
export function assertTimeZone(timeZone: string): void {
  try {
    new Intl.DateTimeFormat('en-US', {timeZone});
  } catch {
    throw new RangeError(`Unknown time zone "${timeZone}"; use an IANA name such as "America/New_York"`);
  }
}

const formats = new Map<string, Intl.DateTimeFormat>();

function formatFor(timeZone: string | undefined): Intl.DateTimeFormat {
  const key = timeZone ?? '';
  let format = formats.get(key);
  if (!format) {
    format = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    formats.set(key, format);
  }
  return format;
}

/** The wall clock in `timeZone` at `ms`, as milliseconds of a UTC date with the same fields. */
function wallMs(ms: number, timeZone: string | undefined): number {
  const parts = formatFor(timeZone).formatToParts(ms);
  const field = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find(p => p.type === type)?.value ?? 0);
  return Date.UTC(field('year'), field('month') - 1, field('day'), field('hour'), field('minute'), field('second'));
}

/** The zone's offset from UTC at `ms`, in milliseconds (east positive). */
const offsetAt = (ms: number, timeZone: string | undefined): number => wallMs(ms, timeZone) - (ms - (ms % 1000));

/** The fields of a zone-less wall time as milliseconds of a UTC date, or undefined when it is not a real date and time. */
function naiveMs(wall: string): number | undefined {
  const m = WALL.exec(wall);
  if (!m) return undefined;
  const field = (i: number) => Number(m[i] ?? 0);
  const [year, month, day, hour, minute, second] = [field(1), field(2), field(3), field(4), field(5), field(6)];
  const ms = Date.UTC(year, month - 1, day, hour, minute, second);
  const d = new Date(ms);
  const real =
    d.getUTCFullYear() === year &&
    d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day &&
    d.getUTCHours() === hour &&
    d.getUTCMinutes() === minute;
  return real ? ms : undefined;
}

/**
 * The instant of an ISO 8601 date and time written with `Z` or an offset, read here rather than by `Date.parse`, which
 * only promises the `±HH:MM` form. Undefined for anything else.
 */
export function instantMs(value: string): number | undefined {
  const offset = OFFSET.exec(value);
  if (!offset) return undefined;
  const naive = naiveMs(value.slice(0, offset.index));
  const [, sign, hours = '0', minutes = '0'] = offset;
  if (naive === undefined || Number(hours) > 23 || Number(minutes) > 59) return undefined;
  const east = (Number(hours) * 60 + Number(minutes)) * MINUTE;
  return sign === '-' ? naive + east : naive - east;
}

/**
 * The wall time `"YYYY-MM-DDTHH:MM"` in `timeZone` (the browser's when undefined) of an ISO 8601 instant written with
 * `Z` or an offset. A zone-less `"YYYY-MM-DDTHH:MM(:SS)"` already is a wall time and is returned to the minute.
 * Anything else is `''`.
 */
export function wallTime(instant: string, timeZone?: string): string {
  const v = instant.trim();
  if (WALL.test(v)) return naiveMs(v) === undefined ? '' : v.slice(0, 16);
  const ms = instantMs(v);
  return ms === undefined ? '' : new Date(wallMs(ms, timeZone)).toISOString().slice(0, 16);
}

/**
 * The UTC instant (`Date#toISOString()`) of the wall time `"YYYY-MM-DDTHH:MM"` in `timeZone` (the browser's when
 * undefined), or undefined when `wall` is not one. A wall time the zone skips (spring forward) moves forward by the gap;
 * one it repeats (fall back) is the earlier instant, as Temporal's `"compatible"`.
 */
export function instantOf(wall: string, timeZone?: string): string | undefined {
  const naive = naiveMs(wall.trim());
  if (naive === undefined) return undefined;
  // The offsets a day either side: a zone changes offset at most once in two days, so these are the only candidates.
  const before = offsetAt(naive - DAY, timeZone);
  const after = offsetAt(naive + DAY, timeZone);
  const fits = [before, after].map(o => naive - o).filter(ms => offsetAt(ms, timeZone) === naive - ms);
  // In a gap neither offset reproduces the wall time; read it with the offset before the gap, which lands past it.
  const ms = fits.length ? Math.min(...fits) : naive - before;
  return new Date(ms).toISOString();
}
