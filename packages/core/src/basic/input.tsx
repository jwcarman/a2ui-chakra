// Input components of the basic catalog: Button, TextField, CheckBox, ChoicePicker, Slider, DateTimeInput.
import {useId, useState, type ReactNode} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {ButtonApi, CheckBoxApi, ChoicePickerApi, DateTimeInputApi, SliderApi, TextFieldApi} from '@a2ui/web_core/catalogs/basic/v1';
import {Button, Checkbox, CheckboxGroup, Field, Flex, Input, RadioGroup, Slider, Textarea, Wrap} from '@chakra-ui/react';
import {one, type Kid} from './layout';
import {toText} from '../text';

// Maps rather than object lookups, so an unexpected string can never hit an inherited key.
const BUTTON_VARIANT = new Map<unknown, 'solid' | 'ghost'>([['primary', 'solid'], ['borderless', 'ghost']]);
const INPUT_TYPE = new Map<unknown, 'number' | 'password'>([['number', 'number'], ['obscured', 'password']]);

// ---- input ------------------------------------------------------------------
export const ChakraButton = createComponentImplementation(ButtonApi, ({props, buildChild, accessibilityRef}) => (
  <Button
    ref={accessibilityRef}
    variant={BUTTON_VARIANT.get(props.variant) ?? 'outline'}
    colorPalette={props.variant === 'primary' ? undefined : 'gray'}
    onClick={() => props.action?.()}
    disabled={props.isValid === false}
    h="auto" minH="10" py="2" whiteSpace="normal" textAlign="start" maxW="100%" // long labels wrap instead of running off a narrow screen
    alignSelf="flex-start" // a Button is as wide as its label, even inside a Column that stretches its children
  >
    {one(props.child as Kid, buildChild)}
  </Button>
));

const errors = (e?: string[]) => (e?.length ? <Field.ErrorText>{e.join(' ')}</Field.ErrorText> : null);

export const ChakraTextField = createComponentImplementation(TextFieldApi, ({props, accessibilityRef, validationErrorsRef}) => {
  const common = {
    value: String(props.value ?? ''),
    placeholder: props.placeholder ? String(props.placeholder) : undefined,
    onChange: (e: {target: {value: string}}) => props.setValue?.(e.target.value),
  };
  return (
    <Field.Root invalid={props.isValid === false}>
      <Field.Label>{props.label}</Field.Label>
      {props.variant === 'longText' ? (
        <Textarea ref={accessibilityRef} {...common} />
      ) : (
        <Input ref={accessibilityRef} {...common} type={INPUT_TYPE.get(props.variant) ?? 'text'} />
      )}
      <div ref={validationErrorsRef}>{errors(props.validationErrors)}</div>
    </Field.Root>
  );
});

export const ChakraCheckBox = createComponentImplementation(CheckBoxApi, ({props, accessibilityRef}) => (
  <Field.Root invalid={props.isValid === false}>
    <Checkbox.Root checked={!!props.value} onCheckedChange={e => props.setValue?.(e.checked === true)}>
      <Checkbox.HiddenInput ref={accessibilityRef} />
      <Checkbox.Control />
      <Checkbox.Label>{props.label}</Checkbox.Label>
    </Checkbox.Root>
    {errors(props.validationErrors)}
  </Field.Root>
));

export const ChakraChoicePicker = createComponentImplementation(ChoicePickerApi, ({props}) => {
  const [filter, setFilter] = useState('');
  const uid = useId();
  const options = ((props.options ?? []) as {label: string; value: string}[]).filter(o => !filter || String(o.label).toLowerCase().includes(filter.toLowerCase()));
  const selected = (Array.isArray(props.value) ? props.value : []) as string[];
  const multiple = props.variant === 'multipleSelection';
  const set = (v: string[]) => props.setValue?.(v);
  const choose = (value: string) => {
    if (!multiple) set([value]);
    else if (selected.includes(value)) set(selected.filter(v => v !== value));
    else set([...selected, value]);
  };
  let choices: ReactNode;
  if (props.displayStyle === 'chips') {
    choices = (
      <Wrap>
        {options.map(o => {
          const on = selected.includes(o.value);
          return (
            <Button key={o.value} size="sm" rounded="full" variant={on ? 'solid' : 'outline'} colorPalette={on ? undefined : 'gray'} aria-pressed={on}
              onClick={() => choose(o.value)}>
              {o.label}
            </Button>
          );
        })}
      </Wrap>
    );
  } else if (multiple) {
    choices = (
      <CheckboxGroup value={selected} onValueChange={set}>
        <Flex direction="column" gap="2">
          {options.map(o => (
            <Checkbox.Root key={o.value} value={o.value} ids={{hiddenInput: `${uid}-${o.value}`}}>
              <Checkbox.HiddenInput /><Checkbox.Control /><Checkbox.Label>{o.label}</Checkbox.Label>
            </Checkbox.Root>
          ))}
        </Flex>
      </CheckboxGroup>
    );
  } else {
    choices = (
      <RadioGroup.Root value={selected[0] ?? null} onValueChange={e => set(e.value ? [e.value] : [])}>
        <Flex direction="column" gap="2">
          {options.map(o => (
            <RadioGroup.Item key={o.value} value={o.value}>
              <RadioGroup.ItemHiddenInput /><RadioGroup.ItemIndicator /><RadioGroup.ItemText>{o.label}</RadioGroup.ItemText>
            </RadioGroup.Item>
          ))}
        </Flex>
      </RadioGroup.Root>
    );
  }
  return (
    <Field.Root invalid={props.isValid === false}>
      {props.label ? <Field.Label>{props.label}</Field.Label> : null}
      {props.filterable ? <Input size="sm" placeholder="Filter…" value={filter} onChange={e => setFilter(e.target.value)} /> : null}
      {choices}
      {errors(props.validationErrors)}
    </Field.Root>
  );
});

export const ChakraSlider = createComponentImplementation(SliderApi, ({props}) => {
  const min = props.min ?? 0, max = props.max;
  const value = Number(props.value ?? min);
  return (
    <Slider.Root min={min} max={max} step={props.steps ? (max - min) / props.steps : 1} value={[value]} onValueChange={e => props.setValue?.(e.value[0])}>
      {props.label ? <Flex justify="space-between"><Slider.Label>{props.label}</Slider.Label><Slider.ValueText /></Flex> : null}
      <Slider.Control>
        <Slider.Track><Slider.Range /></Slider.Track>
        <Slider.Thumbs />
      </Slider.Control>
    </Slider.Root>
  );
});

const pad = (n: number) => String(n).padStart(2, '0');

const HHMM = /^\d{2}:\d{2}$/;
const YMD = /^\d{4}-\d{2}-\d{2}$/;
// A trailing `Z` or `±HH[:MM]`; tested against the time part only, so a date's `-DD` never reads as an offset.
const ZONE = /(?:Z|[+-]\d{2}(?::?\d{2})?)$/i;

/**
 * What a date/time input can show for an ISO 8601 value. A date is its `YYYY-MM-DD`, a time its wall-clock `HH:MM`,
 * a datetime-local the local `YYYY-MM-DDTHH:MM` (a value with `Z` or an offset is converted to local time).
 * Anything unreadable is blank.
 */
function displayValue(type: 'date' | 'time' | 'datetime-local', value: unknown): string {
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

function inputType(enableDate: unknown, enableTime: unknown): 'date' | 'time' | 'datetime-local' {
  if (!enableTime) return 'date';
  return enableDate ? 'datetime-local' : 'time';
}

export const ChakraDateTimeInput = createComponentImplementation(DateTimeInputApi, ({props, accessibilityRef}) => {
  const type = inputType(props.enableDate, props.enableTime);
  return (
    <Field.Root invalid={props.isValid === false}>
      {props.label ? <Field.Label>{props.label}</Field.Label> : null}
      <Input ref={accessibilityRef} type={type} value={displayValue(type, props.value)} min={props.min ? String(props.min) : undefined} max={props.max ? String(props.max) : undefined}
        onChange={e => props.setValue?.(e.target.value)} />
      {errors(props.validationErrors)}
    </Field.Root>
  );
});

