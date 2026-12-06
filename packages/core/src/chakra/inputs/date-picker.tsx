import {useContext, type FocusEvent, type KeyboardEvent, type Ref} from 'react';
import {flushSync} from 'react-dom';
import {DatePicker, Portal, useDatePickerContext, useFieldContext} from '@chakra-ui/react';
import {CalendarDate, parseDate, type DateValue} from '@internationalized/date';
import {LuCalendar} from 'react-icons/lu';
import {toText} from '../../text';
import {useA2uiTheme} from '../../theme';
import {OverlayContentContext} from '../overlays';
import {usePressFormSubmit} from './actions';

// DateTimeInput's date: Chakra's DatePicker, a box typed in the locale's format beside a calendar. The bound value is
// `YYYY-MM-DD`, read and written as a calendar date, never through a JS Date, so no time zone can move it a day.

const YMD = /^\d{4}-\d{2}-\d{2}/;

/** The calendar date at the start of a value (`2026-12-03`, `2026-12-03T23:30:00-05:00`), or undefined. */
export const toCalendarDate = (value: unknown): CalendarDate | undefined => {
  const match = YMD.exec(toText(value).trim());
  if (!match) return undefined;
  try {
    return parseDate(match[0]);
  } catch {
    // Not a real day, such as 2026-02-30.
    return undefined;
  }
};

/** The order of the day, month and year in a locale's numeric dates, e.g. month, day, year in en-US. */
const fieldOrder = (locale: string | undefined): string[] =>
  new Intl.DateTimeFormat(locale, {day: 'numeric', month: 'numeric', year: 'numeric'})
    .formatToParts(new Date(2000, 11, 25))
    .map(p => p.type)
    .filter(t => t === 'day' || t === 'month' || t === 'year');

/** Latin digits for the locale's own (Arabic-Indic, Persian and others), so `٢٠٢٦` reads as `2026`. */
const latinDigits = (text: string, locale: string): string => {
  const own = new Intl.NumberFormat(locale, {useGrouping: false});
  const digits = new Map(Array.from({length: 10}, (_, d) => [own.format(d), String(d)]));
  return [...text].map(c => digits.get(c) ?? c).join('');
};

/**
 * The year a two-digit year means: the one in the 100 years from 49 before this year to 50 after it, so a birth year
 * (`77`) is in the past and a booking (`27`) in the future.
 */
const fullYear = (twoDigits: number): number => {
  const now = new Date().getFullYear();
  const year = now - (now % 100) + twoDigits;
  if (year > now + 50) return year - 100;
  return year < now - 49 ? year + 100 : year;
};

/**
 * A typed date: exactly a day, a month and a year, in the locale's order, that make a real day. Anything else, a part
 * missing or a 13th month, reads as nothing, so nothing is written (the DatePicker's own reading guesses, filling in a
 * missing year and rolling an impossible day into another month). A two-digit year is the one nearest today.
 */
export const parseTyped = (text: string, locale: string): CalendarDate | undefined => {
  const numbers = latinDigits(text, locale).match(/\d+/g)?.map(Number) ?? [];
  if (numbers.length !== 3) return undefined;
  const order = fieldOrder(locale);
  const part = (name: string) => numbers[order.indexOf(name)] ?? 0;
  const [day, month] = [part('day'), part('month')];
  const year = part('year') < 100 ? fullYear(part('year')) : part('year');
  const date = new CalendarDate(year, month, day);
  // CalendarDate clamps an impossible day or month; a date that changed was not a real day.
  return date.year === year && date.month === month && date.day === day ? date : undefined;
};

/**
 * The locale dates are shown and typed in: the provider's, else the browser's, always with the Gregorian calendar. The
 * value is a Gregorian date, and a locale whose own calendar differs (th-TH's Buddhist years) would show and read
 * another year.
 */
const gregorian = (locale: string | undefined): string => {
  const base = locale ?? (typeof navigator === 'undefined' ? undefined : navigator.language);
  return new Intl.Locale(base ?? new Intl.DateTimeFormat().resolvedOptions().locale, {calendar: 'gregory'}).toString();
};

/** Whether a date is outside min and max. */
const outside = (date: DateValue, min?: CalendarDate, max?: CalendarDate) =>
  (min !== undefined && date.compare(min) < 0) || (max !== undefined && date.compare(max) > 0);

type Props = Readonly<{
  value: unknown;
  write: (value: string) => void;
  min?: string;
  max?: string;
  disabled?: boolean;
  inputRef?: Ref<HTMLInputElement>;
}>;

type BoxProps = Readonly<{
  inputRef?: Ref<HTMLInputElement>;
  shownIn: string;
  current: string;
  min?: CalendarDate;
  max?: CalendarDate;
  write: (value: string) => void;
  describedBy?: string;
  invalid?: boolean;
  required?: boolean;
}>;

/**
 * The box a date is typed in. Leaving it, or Enter, writes the typed date; text that is not a date writes nothing and
 * leaving puts back the chosen date's text. Enter with the calendar closed then submits the Form the box is in, as from
 * any one-line field. (The DatePicker's own handling would choose the calendar's focused day,
 * today in an empty field, for text it cannot read.)
 */
function DateBox({inputRef, shownIn, current, min, max, write, describedBy, invalid, required}: BoxProps) {
  const picker = useDatePickerContext();
  const pressSubmit = usePressFormSubmit();
  /** The date typed, "" for an empty box, or undefined when the text is not a date between min and max. */
  const typed = (text: string) => {
    if (text.trim() === '') return '';
    const date = parseTyped(text, shownIn);
    return date && !outside(date, min, max) ? date.toString() : undefined;
  };
  /** The text the box shows for the bound date: left as it is, it writes nothing, even for a date outside min and max. */
  const shown = () => picker.valueAsString[0] ?? '';
  const commit = (e: FocusEvent<HTMLInputElement>) => {
    if (e.currentTarget.value === shown()) return;
    const next = typed(e.currentTarget.value);
    if (next === undefined) e.currentTarget.value = shown();
    else if (next !== current) write(next);
  };
  const enter = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    const text = e.currentTarget.value;
    const next = text === shown() ? current : typed(text);
    // Unreadable text: the DatePicker skips a prevented Enter, and the Form is not submitted with it.
    if (next === undefined) {
      e.preventDefault();
      return;
    }
    // Rendered at once, so the submit Button pressed below already sees the new date (its @checks may read it).
    if (next !== current) flushSync(() => write(next));
    // The DatePicker takes Enter for itself, which stops the browser pressing the Form's submit Button, as it would from
    // a native date box. With the calendar closed, it is pressed here, after the date is written.
    if (!picker.open) pressSubmit();
  };
  return (
    <DatePicker.Input
      ref={inputRef}
      fixOnBlur={false}
      onBlur={commit}
      onKeyDownCapture={enter}
      aria-describedby={describedBy}
      aria-invalid={invalid || undefined}
      aria-required={required || undefined}
    />
  );
}

/** A date picked from a calendar or typed. Writes `YYYY-MM-DD`, or "" when cleared. */
export function DatePickerDate({value, write, min, max, disabled, inputRef}: Props) {
  const {locale} = useA2uiTheme();
  const overlay = useContext(OverlayContentContext);
  // The DatePicker does not join its Field as the other inputs do: its input takes the Field's ids, so the label names
  // it, and the Field's description, error and required state.
  const field = useFieldContext();
  const date = toCalendarDate(value);
  const shownIn = gregorian(locale);
  const [from, to] = [toCalendarDate(min), toCalendarDate(max)];
  return (
    <DatePicker.Root
      value={date ? [date] : []}
      onValueChange={e => write(e.value[0]?.toString() ?? '')}
      // Days outside min and max cannot be picked. Not the DatePicker's own min and max, which would clamp a bound date
      // outside them, showing and then writing another day.
      isDateUnavailable={date => outside(date, from, to)}
      locale={shownIn}
      parse={text => parseTyped(text, shownIn)}
      ids={field ? {input: () => field.ids.control, label: () => field.ids.label} : undefined}
      disabled={disabled}
      width="full"
    >
      <DatePicker.Control>
        <DateBox
          inputRef={inputRef}
          shownIn={shownIn}
          current={date?.toString() ?? ''}
          min={from}
          max={to}
          write={write}
          describedBy={field?.ariaDescribedby}
          invalid={field?.invalid}
          required={field?.required}
        />
        <DatePicker.IndicatorGroup>
          {disabled ? null : <DatePicker.ClearTrigger />}
          <DatePicker.Trigger>
            <LuCalendar />
          </DatePicker.Trigger>
        </DatePicker.IndicatorGroup>
      </DatePicker.Control>
      <Portal container={overlay}>
        <DatePicker.Positioner>
          <DatePicker.Content>
            <DatePicker.View view="day">
              <DatePicker.Header />
              <DatePicker.DayTable />
            </DatePicker.View>
            <DatePicker.View view="month">
              <DatePicker.Header />
              <DatePicker.MonthTable />
            </DatePicker.View>
            <DatePicker.View view="year">
              <DatePicker.Header />
              <DatePicker.YearTable />
            </DatePicker.View>
          </DatePicker.Content>
        </DatePicker.Positioner>
      </Portal>
    </DatePicker.Root>
  );
}
