import {useContext, useEffect, useRef, useState, type KeyboardEvent, type ReactNode, type SyntheticEvent} from 'react';
import {flushSync} from 'react-dom';
import {createComponentImplementation} from '@a2ui/react';
import {Combobox, Flex, Portal, Tag, Text, Wrap, createListCollection} from '@chakra-ui/react';
import {MultiSelectApi, SelectApi} from '../../catalog/chakra/inputs';
import {toText} from '../../text';
import {useA2uiTheme} from '../../theme';
import {OverlayContentContext} from '../overlays';
import {InputShell, useDisabled, useInputValue} from '../shells';
import type {ViewProps} from '../view';
import {optionalText, optionsFrom, refAs, toNumber, toStringList, type Option} from './shared';

// The searchable choosers: Select (one choice) and MultiSelect (several), both a Chakra Combobox. The box's text is
// held here rather than by the Combobox, so text typed and not picked is dropped when the list closes, and the box
// shows the label of a chosen option even when that option is inactive or not among the options at all.

/**
 * Enter picks the highlighted option; with none, the browser would take it as submitting the Form the box is in. A
 * chooser never submits, as a native select never did. It is caught on the root, as the key bubbles up from the input,
 * so the Combobox has already handled it.
 */
export const keepEnter = (e: KeyboardEvent<HTMLElement>) => {
  if (e.key === 'Enter') e.preventDefault();
};

/** The options a search offers: those not inactive whose label contains the text, ignoring case. */
export const matching = (options: Option[], text: string): Option[] => {
  const wanted = text.trim().toLowerCase();
  return options.filter(o => !o.inactive && o.label.toLowerCase().includes(wanted));
};

/** What a chosen value shows: its option's label, marked when inactive, or the value itself without an option. */
export const shownLabel = (options: Option[], value: string, inactiveMark: string): string => {
  const option = options.find(o => o.value === value);
  if (!option) return value;
  return option.inactive ? `${option.label} ${inactiveMark}` : option.label;
};

/** The list's rows: a message when nothing matches, then each option with its description under it and a tick. */
export function OptionItems({items, noMatches}: Readonly<{items: Option[]; noMatches: string}>) {
  return (
    <>
      <Combobox.Empty>{noMatches}</Combobox.Empty>
      {items.map(o => (
        <Combobox.Item key={o.value} item={o}>
          <Flex direction="column">
            <Combobox.ItemText>{o.label}</Combobox.ItemText>
            {o.description === undefined ? null : (
              <Text textStyle="sm" color="fg.muted">
                {o.description}
              </Text>
            )}
          </Flex>
          <Combobox.ItemIndicator />
        </Combobox.Item>
      ))}
    </>
  );
}

/** The searchable choosers' texts, with the provider's replacements. */
export function useChooserTexts() {
  const {messages} = useA2uiTheme();
  return {
    noMatches: messages?.noMatches ?? 'No matches',
    inactive: messages?.inactive ?? '(inactive)',
    remove: messages?.remove ?? 'Remove',
    maxChoices: messages?.maxChoices ?? 'Up to {max}',
  };
}

/**
 * The text being typed, or null when the box is idle, and the option the list highlights; `bind` wires both to a
 * Combobox. Every change that is not typing (a pick, the clear button, leaving the box) and every close of the list ends
 * the typing. Each key highlights the first match the user can pick, in the same update as the text, so Enter right
 * after typing picks it. Both updates are flushed at once: the Combobox writes the box's text in an effect, which
 * otherwise could run a key late and write over the newest key.
 */
export function useTyping(options: Option[], chosen: string[], unavailable: (o: Option) => boolean = () => false) {
  const [typing, setTyping] = useState<string | null>(null);
  const [highlighted, setHighlighted] = useState<string | null>(null);
  // Opening the list highlights the chosen option a frame later. If the user has typed by then, that highlight is stale:
  // it would make Enter pick the old choice rather than the match. The one highlight that frame makes is dropped.
  const openingHighlight = useRef(false);
  return {
    typing,
    items: matching(options, typing ?? ''),
    /** Selects the box's idle text, a chosen label, so what the user types next replaces it and searches afresh. */
    selectIdle: (e: SyntheticEvent<HTMLInputElement>) => {
      if (typing === null) e.currentTarget.select();
    },
    bind: (idle: string) => ({
      inputValue: typing ?? idle,
      highlightedValue: highlighted,
      onHighlightChange: (e: {highlightedValue: string | null}) => {
        const stale = openingHighlight.current && typing !== null;
        openingHighlight.current = false;
        if (!stale) setHighlighted(e.highlightedValue);
      },
      onInputValueChange: (e: {inputValue: string; reason?: string}) => {
        if (e.reason !== 'input-change') {
          setTyping(null);
          return;
        }
        // Typing after a chosen label starts a new search rather than extending the label.
        const next =
          typing === null && idle !== '' && e.inputValue.startsWith(idle)
            ? e.inputValue.slice(idle.length)
            : e.inputValue;
        const first = matching(options, next).find(o => !unavailable(o));
        flushSync(() => {
          setTyping(next);
          setHighlighted(first?.value ?? null);
        });
      },
      onOpenChange: (e: {open: boolean}) => {
        openingHighlight.current = e.open && chosen.length > 0;
        if (e.open) return;
        setTyping(null);
        setHighlighted(null);
      },
    }),
  };
}

const itemToString = (o: Option) => o.label;
const itemToValue = (o: Option) => o.value;

type ListProps = Readonly<{items: Option[]; noMatches: string; children?: ReactNode}>;

/** The open list, in a portal so a scrolling parent does not clip it: the page's body, or the Dialog or Drawer it is in. */
export function ChooserList({items, noMatches, children}: ListProps) {
  const overlay = useContext(OverlayContentContext);
  return (
    <Portal container={overlay}>
      <Combobox.Positioner>
        <Combobox.Content>
          {children}
          <OptionItems items={items} noMatches={noMatches} />
        </Combobox.Content>
      </Combobox.Positioner>
    </Portal>
  );
}

/** One choice from a long list, searchable. Writes the chosen option's value, or "" when cleared. */
export const SelectView = ({props, accessibilityRef, validationErrorsRef}: ViewProps<typeof SelectApi>) => {
  const off = useDisabled(props.disabled);
  const {value, write} = useInputValue(props);
  const texts = useChooserTexts();
  const options = optionsFrom(props.options);
  const current = toText(value);
  // "" is nothing chosen, unless an option has it as its value (an "Any" choice).
  const picked = current !== '' || options.some(o => o.value === '');
  const {items, bind, selectIdle} = useTyping(options, picked ? [current] : []);
  const collection = createListCollection({items, itemToString, itemToValue});
  return (
    <InputShell {...props} accessibilityRef={accessibilityRef} validationErrorsRef={validationErrorsRef}>
      {ref => (
        <Combobox.Root
          collection={collection}
          value={picked ? [current] : []}
          onValueChange={e => write(e.value[0] ?? '')}
          {...bind(picked ? shownLabel(options, current, texts.inactive) : '')}
          openOnClick
          inputBehavior="autohighlight"
          disabled={off}
          width="full"
          onKeyDown={keepEnter}
        >
          <Combobox.Control>
            <Combobox.Input
              ref={refAs(ref)}
              placeholder={optionalText(props.placeholder)}
              onFocus={selectIdle}
              onClick={selectIdle}
            />
            <Combobox.IndicatorGroup>
              <Combobox.ClearTrigger />
              <Combobox.Trigger />
            </Combobox.IndicatorGroup>
          </Combobox.Control>
          <ChooserList items={items} noMatches={texts.noMatches} />
        </Combobox.Root>
      )}
    </InputShell>
  );
};

export const ChakraSelect = createComponentImplementation(SelectApi, SelectView);

/**
 * Several choices from a long list, searchable. The chosen ones show as chips above the box, each with its own remove
 * button; picking a ticked option removes it too. Writes the chosen values, in the order chosen.
 */
export const MultiSelectView = ({props, accessibilityRef, validationErrorsRef}: ViewProps<typeof MultiSelectApi>) => {
  const off = useDisabled(props.disabled);
  const {value, write} = useInputValue(props);
  const texts = useChooserTexts();
  const options = optionsFrom(props.options);
  const chosen = [...new Set(toStringList(value))];
  const max = toNumber(props.max);
  const full = max !== undefined && chosen.length >= max;
  const unavailable = (o: Option) => full && !chosen.includes(o.value);
  const {typing, items, bind} = useTyping(options, chosen, unavailable);
  const collection = createListCollection({items, itemToString, itemToValue, isItemDisabled: unavailable});
  const removeLast = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !typing && chosen.length > 0) write(chosen.slice(0, -1));
  };
  // A removed chip's button leaves the page, so focus moves on, to the next chip's button, else the one before, else the
  // box: a keyboard user keeps their place.
  const holder = useRef<HTMLDivElement>(null);
  const [refocus, setRefocus] = useState<{value: string | null} | null>(null);
  useEffect(() => {
    if (!refocus || !holder.current) return;
    const buttons = [...holder.current.querySelectorAll<HTMLElement>('[data-chip-value]')];
    const next =
      buttons.find(b => b.dataset.chipValue === refocus.value) ??
      holder.current.querySelector<HTMLElement>('[data-scope="combobox"][data-part="input"]');
    next?.focus();
    setRefocus(null);
  }, [refocus]);
  const removeChip = (v: string) => {
    const at = chosen.indexOf(v);
    setRefocus({value: chosen[at + 1] ?? chosen[at - 1] ?? null});
    write(chosen.filter(c => c !== v));
  };
  return (
    <InputShell {...props} accessibilityRef={accessibilityRef} validationErrorsRef={validationErrorsRef}>
      {ref => (
        <Flex ref={holder} direction="column" gap="1.5" width="full">
          {chosen.length === 0 ? null : (
            <Wrap gap="1.5">
              {chosen.map(v => {
                const text = shownLabel(options, v, texts.inactive);
                return (
                  <Tag.Root key={v} size="lg">
                    <Tag.Label>{text}</Tag.Label>
                    <Tag.EndElement>
                      <Tag.CloseTrigger
                        aria-label={`${texts.remove} ${text}`}
                        data-chip-value={v}
                        disabled={off}
                        onClick={() => removeChip(v)}
                      />
                    </Tag.EndElement>
                  </Tag.Root>
                );
              })}
            </Wrap>
          )}
          <Combobox.Root
            multiple
            closeOnSelect={false}
            collection={collection}
            value={chosen}
            onValueChange={e => write(e.value)}
            {...bind('')}
            openOnClick
            inputBehavior="autohighlight"
            disabled={off}
            width="full"
            onKeyDown={keepEnter}
          >
            <Combobox.Control>
              <Combobox.Input ref={refAs(ref)} placeholder={optionalText(props.placeholder)} onKeyDown={removeLast} />
              <Combobox.IndicatorGroup>
                <Combobox.Trigger />
              </Combobox.IndicatorGroup>
            </Combobox.Control>
            <ChooserList items={items} noMatches={texts.noMatches}>
              {full ? (
                <Text px="2" py="1.5" textStyle="xs" color="fg.muted">
                  {texts.maxChoices.replace('{max}', String(max))}
                </Text>
              ) : null}
            </ChooserList>
          </Combobox.Root>
        </Flex>
      )}
    </InputShell>
  );
};

export const ChakraMultiSelect = createComponentImplementation(MultiSelectApi, MultiSelectView);
