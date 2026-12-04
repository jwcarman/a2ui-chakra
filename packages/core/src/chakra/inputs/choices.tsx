import {useId} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {Button, Checkbox, CheckboxGroup, Flex, NativeSelect, RadioGroup, SegmentGroup, Switch, Text, Wrap} from '@chakra-ui/react';
import {CheckboxApi, CheckboxGroupApi, RadioGroupApi, SegmentedControlApi, SelectApi, SwitchApi} from '../../catalog/chakra/inputs';
import {toText} from '../../text';
import {InputShell, useDisabled, useInputValue} from '../shells';
import {optionalText, optionsFrom, refAs, toStringList} from './shared';

// The inputs that pick from a few fixed answers. Each one renders through InputShell and writes through useInputValue.

// A tick box or a switch carries its own label beside the control, so the shell's label above it is left out.

/** A yes or no answer. Writes a boolean. */
export const ChakraCheckbox = createComponentImplementation(CheckboxApi, ({props}) => {
  const off = useDisabled(props.disabled);
  const {value, write} = useInputValue(props);
  return (
    <InputShell {...props} label={undefined}>
      {ref => (
        <Checkbox.Root checked={value === true} disabled={off} onCheckedChange={e => write(e.checked === true)}>
          <Checkbox.HiddenInput ref={refAs(ref)} />
          <Checkbox.Control />
          <Checkbox.Label>{props.label}</Checkbox.Label>
        </Checkbox.Root>
      )}
    </InputShell>
  );
});

/** An on/off setting. Writes a boolean. */
export const ChakraSwitch = createComponentImplementation(SwitchApi, ({props}) => {
  const off = useDisabled(props.disabled);
  const {value, write} = useInputValue(props);
  return (
    <InputShell {...props} label={undefined}>
      {ref => (
        <Switch.Root checked={value === true} disabled={off} onCheckedChange={e => write(e.checked)}>
          <Switch.HiddenInput ref={refAs(ref)} />
          <Switch.Control>
            <Switch.Thumb />
          </Switch.Control>
          <Switch.Label>{props.label}</Switch.Label>
        </Switch.Root>
      )}
    </InputShell>
  );
});

/** One choice from a few, all visible. Writes the chosen option's value. */
export const ChakraRadioGroup = createComponentImplementation(RadioGroupApi, ({props}) => {
  const off = useDisabled(props.disabled);
  const {value, write} = useInputValue(props);
  const options = optionsFrom(props.options);
  const current = toText(value);
  return (
    <InputShell {...props}>
      {() => (
        <RadioGroup.Root value={options.some(o => o.value === current) ? current : null} disabled={off} aria-label={toText(props.label)} onValueChange={e => write(e.value ?? '')}>
          <Flex direction="column" gap="2">
            {options.map(o => (
              <RadioGroup.Item key={o.value} value={o.value} alignItems="flex-start">
                <RadioGroup.ItemHiddenInput />
                <RadioGroup.ItemIndicator />
                <Flex direction="column">
                  <RadioGroup.ItemText>{o.label}</RadioGroup.ItemText>
                  {o.description === undefined ? null : (
                    <Text textStyle="sm" color="fg.muted">
                      {o.description}
                    </Text>
                  )}
                </Flex>
              </RadioGroup.Item>
            ))}
          </Flex>
        </RadioGroup.Root>
      )}
    </InputShell>
  );
});

/** One choice from a long list, as a native dropdown. Writes the chosen option's value. */
export const ChakraSelect = createComponentImplementation(SelectApi, ({props}) => {
  const off = useDisabled(props.disabled);
  const {value, write} = useInputValue(props);
  const options = optionsFrom(props.options);
  const current = toText(value);
  const placeholder = optionalText(props.placeholder);
  // Without a matching option the browser would show the first one as chosen while nothing is in the data model.
  const blank = placeholder !== undefined || !options.some(o => o.value === current);
  return (
    <InputShell {...props}>
      {ref => (
        <NativeSelect.Root disabled={off}>
          <NativeSelect.Field ref={refAs(ref)} value={current} onChange={e => write(e.currentTarget.value)}>
            {blank ? <option value="">{placeholder ?? ''}</option> : null}
            {options.map(o => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </NativeSelect.Field>
          <NativeSelect.Indicator />
        </NativeSelect.Root>
      )}
    </InputShell>
  );
});

/** A few views or modes side by side. Writes the chosen option's value. */
export const ChakraSegmentedControl = createComponentImplementation(SegmentedControlApi, ({props}) => {
  const off = useDisabled(props.disabled);
  const {value, write} = useInputValue(props);
  const options = optionsFrom(props.options);
  const current = toText(value);
  return (
    <InputShell {...props}>
      {ref => (
        <SegmentGroup.Root
          ref={refAs(ref)}
          aria-label={toText(props.label)}
          value={options.some(o => o.value === current) ? current : null}
          disabled={off}
          onValueChange={e => write(e.value ?? '')}
          maxW="100%"
          overflowX="auto"
        >
          <SegmentGroup.Indicator />
          {options.map(o => (
            <SegmentGroup.Item key={o.value} value={o.value}>
              <SegmentGroup.ItemText>{o.label}</SegmentGroup.ItemText>
              <SegmentGroup.ItemHiddenInput />
            </SegmentGroup.Item>
          ))}
        </SegmentGroup.Root>
      )}
    </InputShell>
  );
});

/** Any number of choices from a list: ticked boxes, or toggle chips. Writes the array of chosen values. */
export const ChakraCheckboxGroup = createComponentImplementation(CheckboxGroupApi, ({props}) => {
  const off = useDisabled(props.disabled);
  const uid = useId();
  const {value, write} = useInputValue(props);
  const options = optionsFrom(props.options);
  const known = new Set(options.map(o => o.value));
  const selected = toStringList(value).filter(v => known.has(v));
  const toggle = (v: string) => write(selected.includes(v) ? selected.filter(s => s !== v) : [...selected, v]);
  return (
    <InputShell {...props}>
      {() =>
        props.variant === 'chips' ? (
          <Wrap role="group" aria-label={toText(props.label)}>
            {options.map(o => {
              const on = selected.includes(o.value);
              return (
                <Button key={o.value} size="sm" rounded="full" variant={on ? 'solid' : 'outline'} colorPalette={on ? undefined : 'gray'} aria-pressed={on} disabled={off} onClick={() => toggle(o.value)}>
                  {o.label}
                </Button>
              );
            })}
          </Wrap>
        ) : (
          <CheckboxGroup value={selected} disabled={off} onValueChange={write}>
            <Flex direction="column" gap="2">
              {options.map(o => (
                <Checkbox.Root key={o.value} value={o.value} alignItems="flex-start" ids={{hiddenInput: `${uid}-${o.value}`}}>
                  <Checkbox.HiddenInput />
                  <Checkbox.Control />
                  <Flex direction="column">
                    <Checkbox.Label>{o.label}</Checkbox.Label>
                    {o.description === undefined ? null : (
                      <Text textStyle="sm" color="fg.muted">
                        {o.description}
                      </Text>
                    )}
                  </Flex>
                </Checkbox.Root>
              ))}
            </Flex>
          </CheckboxGroup>
        )
      }
    </InputShell>
  );
});
