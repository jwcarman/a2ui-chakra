import {useState} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {Field, Input, NumberInput, PinInput, RatingGroup, Slider, TagsInput, Textarea} from '@chakra-ui/react';
import {
  DateTimeInputApi,
  DateTimeInstantApi,
  NumberInputApi,
  PinInputApi,
  RatingApi,
  SliderApi,
  TagsInputApi,
  TextFieldApi,
} from '../../catalog/chakra/inputs';
import {EMAIL_MESSAGE, PHONE_MESSAGE, URL_MESSAGE, isEmail, isWebUrl, phoneDisplay, toE164} from '../../contact';
import {useFormatter} from '../../format';
import {useA2uiTheme} from '../../theme';
import {toText} from '../../text';
import {instantOf, wallTime} from '../../zone';
import {useHostedField} from '../form';
import {InputShell, useDisabled, useInputValue} from '../shells';
import type {ViewProps} from '../view';
import {DatePickerDate} from './date-picker';
import {clampInt, optionalText, refAs, toNumber, toStringList} from './shared';

// The inputs that take typed or dragged values. Each one renders through InputShell and writes through useInputValue.

type Contact = {northAmerican?: boolean; phoneMessage?: string; emailMessage?: string; urlMessage?: string};

/** What a field of `type` writes for `text`: the canonical form while the text is valid (E.164, trimmed), else the text as typed. */
function canonical(type: unknown, text: string, contact: Contact): string {
  switch (type) {
    case 'tel':
      return toE164(text, {northAmerican: contact.northAmerican}) ?? text;
    case 'email':
      return isEmail(text.trim()) ? text.trim() : text;
    case 'url':
      return isWebUrl(text.trim()) ? text.trim() : text;
    default:
      return text;
  }
}

/** The built-in rule's message for `text` in a field of `type`, or undefined when it passes, is empty, or the type has no rule. */
function contactError(type: unknown, text: string, contact: Contact): string | undefined {
  const trimmed = text.trim();
  if (trimmed === '') return undefined;
  switch (type) {
    case 'tel':
      return toE164(trimmed, {northAmerican: contact.northAmerican}) === undefined
        ? (contact.phoneMessage ?? PHONE_MESSAGE)
        : undefined;
    case 'email':
      return isEmail(trimmed) ? undefined : (contact.emailMessage ?? EMAIL_MESSAGE);
    case 'url':
      return isWebUrl(trimmed) ? undefined : (contact.urlMessage ?? URL_MESSAGE);
    default:
      return undefined;
  }
}

/**
 * A box the user types into. A tel, email or url field writes the canonical form of what is typed while it is valid
 * (E.164, or the trimmed address) and the text as typed while it is not, and reports its built-in rule's message.
 */
export const TextFieldView = ({props, accessibilityRef, validationErrorsRef}: ViewProps<typeof TextFieldApi>) => {
  const off = useDisabled(props.disabled);
  const {phone, messages} = useA2uiTheme();
  const contact: Contact = {
    northAmerican: phone?.northAmerican,
    phoneMessage: phone?.message,
    emailMessage: messages?.email,
    urlMessage: messages?.url,
  };
  const {value, write} = useInputValue(props);
  const {rules} = useHostedField();
  const current = toText(value);
  // The field keeps what the user typed ("614-555-0142") while it writes the canonical form ("+16145550142"); a new
  // value from the data model replaces it. `written` is the text the field last wrote itself, so that echo is not
  // mistaken for a new value.
  const [text, setText] = useState(current);
  const [seen, setSeen] = useState(current);
  const [written, setWritten] = useState<string | undefined>(undefined);
  if (seen !== current) {
    setSeen(current);
    if (written !== current) {
      setText(current);
      setWritten(current);
    }
  }
  const common = {
    value: text,
    maxLength: rules?.maxLength,
    placeholder: optionalText(props.placeholder),
    disabled: off,
    onChange: (e: {target: {value: string}}) => {
      const next = canonical(props.type, e.target.value, contact);
      setText(e.target.value);
      setWritten(next);
      write(next);
    },
  };
  // On leaving, a valid phone number shows in its display form; the model already holds its E.164 form. The display
  // form is used only when it reads back as the same number: "(614) 555-0142" has no country code, which a provider
  // that turns off the North American rule refuses, so there the text stays as typed.
  const onBlur = () => {
    if (props.type !== 'tel') return;
    const opts = {northAmerican: contact.northAmerican};
    const e164 = toE164(text, opts);
    if (e164 === undefined) return;
    const display = phoneDisplay(e164);
    if (toE164(display, opts) === e164) setText(display);
  };
  return (
    <InputShell
      {...props}
      accessibilityRef={accessibilityRef}
      validationErrorsRef={validationErrorsRef}
      builtInError={contactError(props.type, text, contact)}
    >
      {ref =>
        props.type === 'multiline' ? (
          <Textarea ref={refAs(ref)} {...common} />
        ) : (
          <Input ref={refAs(ref)} {...common} onBlur={onBlur} type={props.type ?? 'text'} />
        )
      }
    </InputShell>
  );
};

export const ChakraTextField = createComponentImplementation(TextFieldApi, TextFieldView);

/** The Intl options of each `format`; the currency comes from the provider. */
const formatOptions = (format: unknown, currency: string): Intl.NumberFormatOptions | undefined => {
  switch (format) {
    case 'integer':
      return {maximumFractionDigits: 0};
    case 'decimal':
      return {maximumFractionDigits: 2};
    case 'currency':
      return {style: 'currency', currency, trailingZeroDisplay: 'stripIfInteger'};
    case 'percent':
      return {style: 'percent', maximumFractionDigits: 1};
    case 'compact': // "1.2K" cannot be typed back, so a compact number is edited in full, like an unformatted one
      return undefined;
    default:
      return undefined;
  }
};

/** An exact number with steppers. Writes a number, never text; an emptied field writes null, a partial entry ("-", "1.") nothing. */
export const NumberInputView = ({props, accessibilityRef, validationErrorsRef}: ViewProps<typeof NumberInputApi>) => {
  const off = useDisabled(props.disabled);
  const {locale, currency} = useA2uiTheme();
  const {value, write} = useInputValue(props);
  const current = toNumber(value);
  const options = formatOptions(props.format, currency);
  // What the field shows for a number: in its format (0.25 as "25%"), so Chakra, which reads the text in that format, agrees.
  const display = (n: number | undefined): string => {
    if (n === undefined) return '';
    return options ? new Intl.NumberFormat(locale, options).format(n) : n.toString();
  };
  // The field keeps what the user is typing ("-", "1.") even while it is not yet a number; a new value from the data
  // model replaces it. `written` is the number the field last wrote itself, so that echo is not mistaken for a new value.
  const [text, setText] = useState(() => display(current));
  const [seen, setSeen] = useState(current);
  const [written, setWritten] = useState(current);
  if (seen !== current) {
    setSeen(current);
    if (written !== current) {
      setText(display(current));
      setWritten(current);
    }
  }
  return (
    <InputShell {...props} accessibilityRef={accessibilityRef} validationErrorsRef={validationErrorsRef}>
      {ref => (
        <NumberInput.Root
          width="full"
          value={text}
          min={props.min}
          max={props.max}
          step={props.step ?? 1}
          locale={locale}
          formatOptions={options}
          disabled={off}
          onValueChange={e => {
            setText(e.value);
            const n = e.valueAsNumber;
            if (e.value === '') {
              setWritten(undefined);
              if (current !== undefined) write(null); // already empty: nothing changed, so nothing to send
            } else if (Number.isFinite(n) && n !== current) {
              setWritten(n);
              write(n); // "1." parses to the 1 already written, so it sends nothing
            }
          }}
        >
          <NumberInput.Control />
          <NumberInput.Input ref={refAs(ref)} />
        </NumberInput.Root>
      )}
    </InputShell>
  );
};

export const ChakraNumberInput = createComponentImplementation(NumberInputApi, NumberInputView);

export const SliderView = ({props, accessibilityRef, validationErrorsRef}: ViewProps<typeof SliderApi>) => {
  const off = useDisabled(props.disabled);
  const formatter = useFormatter();
  const {value, write} = useInputValue(props);
  const min = props.min ?? 0;
  const current = toNumber(value) ?? min;
  const label = toText(props.label);
  return (
    <InputShell
      {...props}
      accessibilityRef={accessibilityRef}
      validationErrorsRef={validationErrorsRef}
      label={props.showValue === true ? undefined : props.label}
    >
      {ref => (
        <Slider.Root
          width="full"
          min={min}
          max={props.max}
          step={props.step ?? 1}
          value={[current]}
          disabled={off}
          onValueChange={e => write(e.value[0])}
        >
          {props.showValue === true ? (
            <Slider.Label display="flex" justifyContent="space-between" width="full">
              {label}
              <Slider.ValueText>{formatter.format(current, 'decimal')}</Slider.ValueText>
            </Slider.Label>
          ) : null}
          <Slider.Control>
            <Slider.Track>
              <Slider.Range />
            </Slider.Track>
            {/* The thumb is named by its aria-label (the label, or @accessibility's): Ark's aria-labelledby would override it, and
                without showValue it points at a label that is not rendered. An empty value is ignored when the name is computed. */}
            <Slider.Thumb index={0} ref={refAs(ref)} aria-label={label} aria-labelledby="">
              <Slider.HiddenInput />
            </Slider.Thumb>
          </Slider.Control>
        </Slider.Root>
      )}
    </InputShell>
  );
};

export const ChakraSlider = createComponentImplementation(SliderApi, SliderView);

const pad = (n: number) => String(n).padStart(2, '0');

const HHMM = /^\d{2}:\d{2}$/;
const YMD = /^\d{4}-\d{2}-\d{2}$/;
// A trailing `Z` or `±HH[:MM]`; tested against the time part only, so a date's `-DD` never reads as an offset.
const ZONE = /(?:Z|[+-]\d{2}(?::?\d{2})?)$/i;

type InputKind = 'date' | 'time' | 'datetime-local';

/**
 * What a date/time input can show for an ISO 8601 value. A date is its `YYYY-MM-DD`, a time its wall-clock `HH:MM`,
 * a datetime-local the local `YYYY-MM-DDTHH:MM` (a value with `Z` or an offset is converted to local time).
 * Anything unreadable is blank.
 */
function displayValue(type: InputKind, value: unknown): string {
  const v = toText(value).trim();
  const [datePart = '', timePart = v] = v.includes('T') ? v.split('T') : [v.includes(':') ? '' : v, v];
  const time = timePart.slice(0, 5);
  if (type === 'time') return HHMM.test(time) ? time : '';
  const date = datePart.slice(0, 10);
  if (type === 'date') return YMD.test(date) ? date : '';
  if (!YMD.test(date) || !HHMM.test(time)) return '';
  const parsed = new Date(v);
  if (!v.includes('T') || !ZONE.test(timePart)) return `${date}T${time}`;
  if (Number.isNaN(parsed.getTime())) return '';
  return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}T${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`;
}

const KIND: Record<string, InputKind> = {date: 'date', time: 'time', datetime: 'datetime-local'};

/**
 * A date, a time, or a date and time. With `instant`, a date and time is read as an instant and shown in the provider's
 * time zone, and what the user types there is written as a UTC instant; a date and a time are as without it.
 */
export const DateTimeInputView = ({
  props,
  accessibilityRef,
  validationErrorsRef,
  instant = false,
}: ViewProps<typeof DateTimeInputApi> & {instant?: boolean}) => {
  const off = useDisabled(props.disabled);
  const {value, write} = useInputValue(props);
  const {timeZone} = useA2uiTheme();
  const type = KIND[String(props.type)] ?? 'date';
  const zoned = instant && type === 'datetime-local';
  const shown = (v: unknown) => (zoned ? wallTime(toText(v), timeZone) : displayValue(type, v));
  const bound = (v: unknown) => (zoned ? optionalText(shown(v)) : optionalText(v));
  return (
    <InputShell {...props} accessibilityRef={accessibilityRef} validationErrorsRef={validationErrorsRef}>
      {ref =>
        type === 'date' ? (
          <DatePickerDate
            value={value}
            write={write}
            min={optionalText(props.min)}
            max={optionalText(props.max)}
            disabled={off}
            inputRef={refAs(ref)}
          />
        ) : (
          <Input
            ref={refAs(ref)}
            type={type}
            value={shown(value)}
            min={bound(props.min)}
            max={bound(props.max)}
            disabled={off}
            // Written only here, on an edit: showing a value, or leaving the field unchanged, never rewrites it.
            onChange={e => write(zoned ? (instantOf(e.target.value, timeZone) ?? e.target.value) : e.target.value)}
          />
        )
      }
    </InputShell>
  );
};

export const ChakraDateTimeInput = createComponentImplementation(DateTimeInputApi, DateTimeInputView);

/** DateTimeInput in a catalog defined with `dateTime: "instant"`. */
export const ChakraDateTimeInstantInput = createComponentImplementation(DateTimeInstantApi, view => (
  <DateTimeInputView {...view} instant />
));

/** The positions of the boxes, 0 to length - 1. */
const slotsOf = (length: number): number[] => Array.from({length}, (_, slot) => slot);

/** One box per character of `code`, in order. */
const boxesOf = (code: string): string[] => [...code];

/**
 * A short one-time code, one box per character. Writes the characters typed so far as one string.
 *
 * The boxes are kept here rather than rebuilt from that string: clearing a middle box leaves a gap the joined string
 * cannot show, and rebuilding from it would shift the later characters left. A value from the data model replaces the
 * boxes only when it is not the string this component wrote itself (the agent, or another input, changed it).
 */
export const PinInputView = ({props, accessibilityRef, validationErrorsRef}: ViewProps<typeof PinInputApi>) => {
  const off = useDisabled(props.disabled);
  const length = clampInt(props.length, 4, 8, 6);
  const {value, write} = useInputValue(props);
  const code = toText(value);
  const [boxes, setBoxes] = useState(() => boxesOf(code));
  const [seen, setSeen] = useState(code);
  const [written, setWritten] = useState<string | undefined>(undefined);
  if (seen !== code) {
    setSeen(code);
    if (code !== written) setBoxes(boxesOf(code));
  }
  const shown = slotsOf(length).map(slot => boxes[slot] ?? '');
  return (
    <InputShell {...props} accessibilityRef={accessibilityRef} validationErrorsRef={validationErrorsRef}>
      {ref => (
        <PinInput.Root
          count={length}
          value={shown}
          mask={props.mask === true}
          type="alphanumeric"
          otp
          disabled={off}
          aria-label={toText(props.label)}
          onValueChange={e => {
            setBoxes(e.value);
            setWritten(e.valueAsString);
            write(e.valueAsString);
          }}
        >
          <PinInput.HiddenInput />
          <PinInput.Control ref={refAs(ref)}>
            {/* The slots are fixed positions: box n is always the n-th character, so its position is a stable key. */}
            {slotsOf(length).map(slot => (
              <PinInput.Input key={`pin-${slot}`} index={slot} />
            ))}
          </PinInput.Control>
        </PinInput.Root>
      )}
    </InputShell>
  );
};

export const ChakraPinInput = createComponentImplementation(PinInputApi, PinInputView);

/** A star rating. Writes the number of stars chosen. */
export const RatingView = ({props, accessibilityRef, validationErrorsRef}: ViewProps<typeof RatingApi>) => {
  const off = useDisabled(props.disabled);
  const count = clampInt(props.count, 1, 10, 5);
  const {value, write} = useInputValue(props);
  return (
    <InputShell {...props} accessibilityRef={accessibilityRef} validationErrorsRef={validationErrorsRef}>
      {ref => (
        <RatingGroup.Root
          count={count}
          value={toNumber(value) ?? 0}
          disabled={off}
          aria-label={toText(props.label)}
          onValueChange={e => write(e.value)}
        >
          <RatingGroup.HiddenInput />
          <RatingGroup.Control ref={refAs(ref)}>
            <RatingGroup.Items />
          </RatingGroup.Control>
        </RatingGroup.Root>
      )}
    </InputShell>
  );
};

export const ChakraRating = createComponentImplementation(RatingApi, RatingView);

/** A free-form list of short entries. Writes the list of strings; an entry left in the input is added when it loses focus. */
export const TagsInputView = ({props, accessibilityRef, validationErrorsRef}: ViewProps<typeof TagsInputApi>) => {
  const off = useDisabled(props.disabled);
  const {value, write} = useInputValue(props);
  return (
    // Chakra points the field's label at the hidden input, so the label sits inside the TagsInput, where it names the typing box.
    <InputShell
      {...props}
      accessibilityRef={accessibilityRef}
      validationErrorsRef={validationErrorsRef}
      label={undefined}
    >
      {ref => (
        <TagsInput.Root
          value={toStringList(value)}
          max={toNumber(props.max)}
          blurBehavior="add"
          addOnPaste
          disabled={off}
          onValueChange={e => write(e.value)}
        >
          <TagsInput.Label>
            {props.label}
            <Field.RequiredIndicator />
          </TagsInput.Label>
          <TagsInput.Control>
            <TagsInput.Items />
            <TagsInput.Input ref={refAs(ref)} placeholder={optionalText(props.placeholder)} />
          </TagsInput.Control>
          <TagsInput.HiddenInput />
        </TagsInput.Root>
      )}
    </InputShell>
  );
};

export const ChakraTagsInput = createComponentImplementation(TagsInputApi, TagsInputView);
