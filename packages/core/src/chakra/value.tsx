import {Link} from '@chakra-ui/react';
import {FORMAT, VALUE_FORMAT} from '../catalog/chakra/rules';
import {isEmail, isWebUrl} from '../contact';
import {useFormatter} from '../format';
import type {ValueFormat} from '../format';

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

/**
 * One value shown with its format: a number or money as formatted text, a phone as a tel: link, an email as a mailto:
 * link and a web address as a link that opens in a new tab. A value its format cannot read is shown as text, and a
 * number that is not finite as nothing.
 */
export function ValueCell({value, format}: Readonly<{value: unknown; format?: ValueFormat}>) {
  const {format: show} = useFormatter();
  if (typeof value === 'number' && !Number.isFinite(value)) return null;
  const text = show(value, format);
  const href = hrefOf(value, format);
  if (!href) return <>{text}</>;
  const web = format === 'url';
  return (
    <Link href={href} target={web ? '_blank' : undefined} rel={web ? 'noopener noreferrer' : undefined}>
      {text}
    </Link>
  );
}
