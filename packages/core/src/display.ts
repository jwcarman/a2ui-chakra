// Pure display helpers for DataTable columns and DataList items. Each returns undefined when the value is not readable
// as its format, so the caller shows it as it is.
import {toText} from './text';
import {instantMs, wallTime} from './zone';

type Style = 'date' | 'dateTime' | 'time';

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
const WALL_FIELDS = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/;
const CLOCK = /^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/;

const formats = new Map<string, Intl.DateTimeFormat>();

function formatter(locale: string | undefined, timeZone: string | undefined, style: Style): Intl.DateTimeFormat {
  const key = `${locale ?? ''}|${timeZone ?? ''}|${style}`;
  let format = formats.get(key);
  if (!format) {
    const options: Intl.DateTimeFormatOptions =
      style === 'date'
        ? {dateStyle: 'medium'}
        : style === 'dateTime'
          ? {dateStyle: 'medium', timeStyle: 'short'}
          : {timeStyle: 'short'};
    format = new Intl.DateTimeFormat(locale, {...options, timeZone});
    formats.set(key, format);
  }
  return format;
}

/** The ms of a UTC date with a real calendar day's fields, or undefined when the day does not exist. */
function dayMs(year: number, month: number, day: number): number | undefined {
  const ms = Date.UTC(year, month - 1, day);
  const d = new Date(ms);
  return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day ? ms : undefined;
}

/** A zone-less wall time `YYYY-MM-DDTHH:MM(:SS)` as the ms of a UTC date with the same fields. */
function wallMs(v: string): number | undefined {
  const m = WALL_FIELDS.exec(v);
  if (!m || wallTime(v) === '' || instantMs(v) !== undefined) return undefined;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]));
}

/** True for null, undefined, '', a list with nothing to show, and a number that is not finite. */
export function isEmptyValue(v: unknown): boolean {
  if (v == null || v === '') return true;
  if (typeof v === 'number') return !Number.isFinite(v);
  return Array.isArray(v) && v.every(isEmptyValue);
}

/** A calendar day, an instant (in `timeZone`) or a zone-less date and time (its own day), as a medium date. */
export function showDate(v: unknown, locale: string | undefined, timeZone: string | undefined): string | undefined {
  if (typeof v !== 'string') return undefined;
  const s = v.trim();
  const day = DAY.exec(s);
  if (day) {
    const ms = dayMs(Number(day[1]), Number(day[2]), Number(day[3]));
    return ms === undefined ? undefined : formatter(locale, 'UTC', 'date').format(ms);
  }
  const wall = wallMs(s);
  if (wall !== undefined) return formatter(locale, 'UTC', 'date').format(wall);
  const instant = instantMs(s);
  return instant === undefined ? undefined : formatter(locale, timeZone, 'date').format(instant);
}

/** An instant (in `timeZone`) or a zone-less date and time (as it is), as a medium date and short time. */
export function showDateTime(v: unknown, locale: string | undefined, timeZone: string | undefined): string | undefined {
  if (typeof v !== 'string') return undefined;
  const s = v.trim();
  const wall = wallMs(s);
  if (wall !== undefined) return formatter(locale, 'UTC', 'dateTime').format(wall);
  const instant = instantMs(s);
  return instant === undefined ? undefined : formatter(locale, timeZone, 'dateTime').format(instant);
}

/** `HH:MM` or `HH:MM:SS` (hours 00-23) as a short time. */
export function showTime(v: unknown, locale: string | undefined): string | undefined {
  if (typeof v !== 'string') return undefined;
  const m = CLOCK.exec(v.trim());
  if (!m) return undefined;
  return formatter(locale, 'UTC', 'time').format(Date.UTC(2000, 0, 1, Number(m[1]), Number(m[2])));
}

/** The items of an array shown as text and joined with ", ", skipping null and blank ones; undefined for a non-array. */
export function showList(v: unknown): string | undefined {
  if (!Array.isArray(v)) return undefined;
  return v
    .filter(item => !isEmptyValue(item))
    .map(toText)
    .join(', ');
}

/** `true` or `false` as the given words; undefined for anything else. */
export function showBoolean(v: unknown, words: {yes: string; no: string}): string | undefined {
  return typeof v === 'boolean' ? (v ? words.yes : words.no) : undefined;
}

/** The key a string, number or boolean looks up in `labels` or `tones`; undefined for anything else. */
export function lookupKey(v: unknown): string | undefined {
  return typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean' ? String(v) : undefined;
}
