import {Badge, Link, Text} from '@chakra-ui/react';
import {FORMAT, VALUE_FORMAT} from '../catalog/chakra/rules';
import {isEmail, isWebUrl} from '../contact';
import {isEmptyValue, lookupKey, showBoolean, showDate, showDateTime, showList, showTime} from '../display';
import {useFormatter} from '../format';
import type {ValueFormat} from '../format';
import {toText} from '../text';
import {useA2uiTheme} from '../theme';
import {paletteFor} from './tone';

const VALUE_FORMATS = new Set<string>(VALUE_FORMAT.options);
const NUMBER_FORMATS = new Set<string>(FORMAT.options);

/** The format a prop names, when it is one; anything else (a typo, a number, nothing) is no format. */
export const asValueFormat = (v: unknown): ValueFormat | undefined =>
  typeof v === 'string' && VALUE_FORMATS.has(v) ? (v as ValueFormat) : undefined;

/** True for the formats that show amounts (the number formats and money), which sit right-aligned in a column. */
export const isAmountFormat = (f: ValueFormat | undefined): boolean =>
  f !== undefined && (f === 'money' || NUMBER_FORMATS.has(f));

/** The link a phone, email or url value opens, or undefined when it is shown as text. Only http and https pages are linked. */
function hrefOf(value: unknown, format: ValueFormat | undefined): string | undefined {
  if (typeof value !== 'string' || value === '') return undefined;
  if (format === 'phone') return `tel:${value}`;
  if (format === 'email' && isEmail(value)) return `mailto:${value}`;
  if (format === 'url' && isWebUrl(value)) return value;
  return undefined;
}

/** The entry a map holds for a value's key, when the map is an object and has that key of its own. */
function lookup<T>(map: unknown, key: string | undefined): T | undefined {
  if (key === undefined || map == null || typeof map !== 'object' || !Object.hasOwn(map, key)) return undefined;
  return (map as Record<string, T>)[key];
}

type Context = {locale: string | undefined; timeZone: string | undefined; words: {yes: string; no: string}};

/** The text a date, dateTime, time, list or boolean format shows for a value; undefined for any other format or an unreadable value. */
function showByFormat(value: unknown, format: ValueFormat | undefined, ctx: Context): string | undefined {
  switch (format) {
    case 'date':
      return showDate(value, ctx.locale, ctx.timeZone);
    case 'dateTime':
      return showDateTime(value, ctx.locale, ctx.timeZone);
    case 'time':
      return showTime(value, ctx.locale);
    case 'list':
      return showList(value);
    case 'boolean':
      return showBoolean(value, ctx.words);
    default:
      return undefined;
  }
}

/**
 * One value shown with its format: a number or money as formatted text, a date, time or list as text, a boolean as
 * Yes or No, a phone as a tel: link, an email as a mailto: link and a web address as a link that opens in a new tab.
 * A badge format shows the value as a coloured label, `labels` swaps a value for its label and `tones` colours a
 * badge. An empty value shows `emptyText` (muted) or nothing. A value its format cannot read is shown as text.
 */
/** What an empty value shows: `emptyText`, muted, or nothing. */
function EmptyValue({emptyText}: Readonly<{emptyText?: string}>) {
  if (typeof emptyText !== 'string' || emptyText === '') return null;
  return (
    <Text as="span" color="fg.muted">
      {emptyText}
    </Text>
  );
}

/** The words a boolean shows: the provider's, else "Yes" and "No". */
const yesNo = (messages: {yes?: string; no?: string} | undefined) => ({
  yes: messages?.yes ?? 'Yes',
  no: messages?.no ?? 'No',
});

/** Text, as a link when the value has one: a web address opens in a new tab. */
function LinkedText({text, href, web}: Readonly<{text: string; href: string | undefined; web: boolean}>) {
  if (!href) return <>{text}</>;
  if (!web) return <Link href={href}>{text}</Link>;
  return (
    <Link href={href} target="_blank" rel="noopener noreferrer">
      {text}
    </Link>
  );
}

export function ValueCell({
  value,
  format,
  labels,
  tones,
  emptyText,
}: Readonly<{
  value: unknown;
  format?: ValueFormat;
  labels?: Record<string, string>;
  tones?: Record<string, string>;
  emptyText?: string;
}>) {
  const {format: show} = useFormatter();
  const {locale, timeZone, messages} = useA2uiTheme();
  if (isEmptyValue(value)) return <EmptyValue emptyText={emptyText} />;
  const key = lookupKey(value);
  const label = lookup<unknown>(labels, key);
  const labelText = typeof label === 'string' ? label : undefined;
  if (format === 'badge' && key !== undefined) {
    return (
      <Badge colorPalette={paletteFor(lookup(tones, key))} variant="subtle">
        {labelText ?? toText(value)}
      </Badge>
    );
  }
  if (labelText !== undefined && format === undefined) return <>{labelText}</>;
  const shown = showByFormat(value, format, {locale, timeZone, words: yesNo(messages)});
  return <LinkedText text={shown ?? show(value, format)} href={hrefOf(value, format)} web={format === 'url'} />;
}
