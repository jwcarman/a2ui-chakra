import {useState} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {Input, NumberInput, PinInput, RatingGroup, Slider, TagsInput, Textarea} from '@chakra-ui/react';
import {DateTimeInputApi, NumberInputApi, PinInputApi, RatingApi, SliderApi, TagsInputApi, TextFieldApi} from '../../catalog/chakra/inputs';
import {useFormatter} from '../../format';
import {useA2uiTheme} from '../../theme';
import {toText} from '../../text';
import {InputShell, useInputValue} from '../shells';
import {clampInt, optionalText, refAs, toNumber, toStringList} from './shared';

// The inputs that take typed or dragged values. Each one renders through InputShell and writes through useInputValue.

export const ChakraTextField = createComponentImplementation(TextFieldApi, ({props}) => {
  const {value, write} = useInputValue(props);
  const common = {
    value: toText(value),
    placeholder: optionalText(props.placeholder),
    disabled: props.disabled === true,
    onChange: (e: {target: {value: string}}) => write(e.target.value),
  };
  return (
    <InputShell {...props}>
      {ref => (props.type === 'multiline' ? <Textarea ref={refAs(ref)} {...common} /> : <Input ref={refAs(ref)} {...common} type={props.type ?? 'text'} />)}
    </InputShell>
  );
});

const asText = (n: number | undefined): string => (n === undefined ? '' : n.toString());

/** The Intl options of each `format`; the currency comes from the provider. */
const formatOptions = (format: unknown, currency: string): Intl.NumberFormatOptions | undefined => {
  switch (format) {
    case 'integer':
      return {maximumFractionDigits: 0};
    case 'decimal':
      return {maximumFractionDigits: 2};
    case 'currency':
      return {style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: 0};
    case 'percent':
      return {style: 'percent', maximumFractionDigits: 1};
    case 'compact':
      return {notation: 'compact', maximumFractionDigits: 1};
    default:
      return undefined;
  }
};

/** An exact number with steppers. Writes a number, never text; an emptied field writes null, a partial entry ("-", "1.") nothing. */
export const ChakraNumberInput = createComponentImplementation(NumberInputApi, ({props}) => {
  const {locale, currency} = useA2uiTheme();
  const {value, write} = useInputValue(props);
  const current = toNumber(value);
  // The field keeps what the user is typing ("-", "1.") even while it is not yet a number; a new value from the data
  // model replaces it.
  const [text, setText] = useState(asText(current));
  const [seen, setSeen] = useState(current);
  if (seen !== current) {
    setSeen(current);
    if (toNumber(text) !== current) setText(asText(current));
  }
  return (
    <InputShell {...props}>
      {ref => (
        <NumberInput.Root
          value={text}
          min={props.min}
          max={props.max}
          step={props.step ?? 1}
          locale={locale}
          formatOptions={formatOptions(props.format, currency)}
          disabled={props.disabled === true}
          onValueChange={e => {
            setText(e.value);
            if (e.value === '') {
              if (current !== undefined) write(null); // already empty: nothing changed, so nothing to send
            }
            else if (Number.isFinite(e.valueAsNumber) && e.valueAsNumber !== current) write(e.valueAsNumber); // "1." parses to the 1 already written
          }}
        >
          <NumberInput.Control />
          <NumberInput.Input ref={refAs(ref)} />
        </NumberInput.Root>
      )}
    </InputShell>
  );
});

export const ChakraSlider = createComponentImplementation(SliderApi, ({props}) => {
  const formatter = useFormatter();
  const {value, write} = useInputValue(props);
  const min = props.min ?? 0;
  const current = toNumber(value) ?? min;
  const label = toText(props.label);
  return (
    <InputShell {...props} label={props.showValue === true ? undefined : props.label}>
      {() => (
        <Slider.Root
          min={min}
          max={props.max}
          step={props.step ?? 1}
          value={[current]}
          disabled={props.disabled === true}
          aria-label={[label]}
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
            <Slider.Thumbs />
          </Slider.Control>
        </Slider.Root>
      )}
    </InputShell>
  );
});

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

export const ChakraDateTimeInput = createComponentImplementation(DateTimeInputApi, ({props}) => {
  const {value, write} = useInputValue(props);
  const type = KIND[String(props.type)] ?? 'date';
  return (
    <InputShell {...props}>
      {ref => (
        <Input
          ref={refAs(ref)}
          type={type}
          value={displayValue(type, value)}
          min={optionalText(props.min)}
          max={optionalText(props.max)}
          disabled={props.disabled === true}
          onChange={e => write(e.target.value)}
        />
      )}
    </InputShell>
  );
});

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
export const ChakraPinInput = createComponentImplementation(PinInputApi, ({props}) => {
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
    <InputShell {...props}>
      {ref => (
        <PinInput.Root
          count={length}
          value={shown}
          mask={props.mask === true}
          type="alphanumeric"
          otp
          disabled={props.disabled === true}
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
});

/** A star rating. Writes the number of stars chosen. */
export const ChakraRating = createComponentImplementation(RatingApi, ({props}) => {
  const count = clampInt(props.count, 1, 10, 5);
  const {value, write} = useInputValue(props);
  return (
    <InputShell {...props}>
      {ref => (
        <RatingGroup.Root count={count} value={toNumber(value) ?? 0} disabled={props.disabled === true} aria-label={toText(props.label)} onValueChange={e => write(e.value)}>
          <RatingGroup.HiddenInput />
          <RatingGroup.Control ref={refAs(ref)}>
            <RatingGroup.Items />
          </RatingGroup.Control>
        </RatingGroup.Root>
      )}
    </InputShell>
  );
});

/** A free-form list of short entries. Writes the list of strings; an entry left in the input is added when it loses focus. */
export const ChakraTagsInput = createComponentImplementation(TagsInputApi, ({props}) => {
  const {value, write} = useInputValue(props);
  return (
    // Chakra points the field's label at the hidden input, so the label sits inside the TagsInput, where it names the typing box.
    <InputShell {...props} label={undefined}>
      {ref => (
        <TagsInput.Root value={toStringList(value)} max={toNumber(props.max)} blurBehavior="add" addOnPaste disabled={props.disabled === true} onValueChange={e => write(e.value)}>
          <TagsInput.Label>{props.label}</TagsInput.Label>
          <TagsInput.Control>
            <TagsInput.Items />
            <TagsInput.Input ref={refAs(ref)} placeholder={optionalText(props.placeholder)} />
          </TagsInput.Control>
          <TagsInput.HiddenInput />
        </TagsInput.Root>
      )}
    </InputShell>
  );
});
