import {useContext} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {Button, Fieldset, Menu, Portal, Stack} from '@chakra-ui/react';
import {LuChevronDown} from 'react-icons/lu';
import {ButtonApi, FieldsetApi, MenuApi} from '../../catalog/chakra/inputs';
import {many} from '../../basic/layout';
import type {Kid} from '../../basic/layout';
import {keyed, toText} from '../../text';
import {useA2uiTheme} from '../../theme';
import type {IconComponent} from '../../icons';
import {FieldsetDisabledContext} from '../shells';
import {paletteFor} from '../tone';
import {actionOf, objects, optionalText} from './shared';

// Fieldset groups inputs; Button and Menu send actions. They belong to the inputs family, but have no value to write.

/** The icon for a catalog icon name, or nothing for a missing or unknown name. */
function useIcon(name: unknown): IconComponent | undefined {
  const icons = useA2uiTheme().icons as Partial<Record<string, IconComponent>>;
  return typeof name === 'string' && Object.hasOwn(icons, name) ? icons[name] : undefined;
}

const BUTTON_SIZE: Record<string, 'sm' | 'md' | 'lg'> = {sm: 'sm', md: 'md', lg: 'lg'};

/** Related inputs under a title. `disabled` makes every input in it read-only. */
export const ChakraFieldset = createComponentImplementation(FieldsetApi, ({props, buildChild}) => {
  const inDisabledFieldset = useContext(FieldsetDisabledContext);
  const disabled = props.disabled === true || inDisabledFieldset;
  const description = optionalText(props.description);
  return (
    <FieldsetDisabledContext.Provider value={disabled}>
      <Fieldset.Root disabled={disabled}>
        <Stack gap="1">
          <Fieldset.Legend>{props.title}</Fieldset.Legend>
          {description === undefined ? null : <Fieldset.HelperText>{description}</Fieldset.HelperText>}
        </Stack>
        <Fieldset.Content>{many(props.children as Kid[] | undefined, buildChild)}</Fieldset.Content>
      </Fieldset.Root>
    </FieldsetDisabledContext.Provider>
  );
});

/** A button that sends its action. `disabled` blocks it; the tone picks the colour palette. */
export const ChakraButton = createComponentImplementation(ButtonApi, ({props}) => {
  const Glyph = useIcon(props.icon);
  const tone = props.tone ?? 'neutral';
  return (
    <Button
      variant={props.variant ?? 'outline'}
      colorPalette={tone === 'neutral' && props.variant === 'solid' ? undefined : paletteFor(tone)}
      size={BUTTON_SIZE[String(props.size)] ?? 'md'}
      disabled={props.disabled === true}
      onClick={() => actionOf(props.action)?.()}
      whiteSpace="normal" // long labels wrap instead of running off a narrow screen
      textAlign="start"
      maxW="100%"
      alignSelf="flex-start" // a Button is as wide as its label, even inside a Column that stretches its children
    >
      {Glyph ? <Glyph aria-hidden size={16} /> : null}
      {toText(props.label)}
    </Button>
  );
});

type Entry = {label: string; icon?: string; action?: unknown; error: boolean};

/** Error items use the red palette; the rest inherit the accent. */
const errorStyle = {colorPalette: 'red', color: 'colorPalette.fg', _highlighted: {bg: 'colorPalette.subtle'}} as const;

/** Several actions behind one button. Choosing an item sends its action. Items without a label are skipped. */
export const ChakraMenu = createComponentImplementation(MenuApi, ({props, context}) => {
  const icons = useA2uiTheme().icons as Partial<Record<string, IconComponent>>;
  const entries = keyed(
    objects(props.items).flatMap((i): Entry[] => {
      const label = toText(i.label).trim();
      return label ? [{label, icon: typeof i.icon === 'string' ? i.icon : undefined, action: i.action, error: i.tone === 'error'}] : [];
    }),
  );
  const byValue = new Map(entries.map(({key, item}) => [key, item]));
  // The binder does not resolve an action nested inside an `items` list, so the item's action is sent through the
  // component's context, which resolves its data paths from the item's own place in the data model.
  const send = (action: unknown) => {
    if (typeof action === 'function') (action as () => void)();
    else if (action != null && typeof action === 'object') void context.dispatchAction(action as Record<string, unknown>);
  };
  return (
    <Menu.Root onSelect={d => send(byValue.get(d.value)?.action)}>
      <Menu.Trigger asChild>
        <Button variant="outline" alignSelf="flex-start">
          {toText(props.label)}
          <LuChevronDown />
        </Button>
      </Menu.Trigger>
      <Portal>
        <Menu.Positioner>
          <Menu.Content>
            {entries.map(({key, item}) => {
              const Glyph = item.icon !== undefined && Object.hasOwn(icons, item.icon) ? icons[item.icon] : undefined;
              return (
                <Menu.Item key={key} value={key} data-tone={item.error ? 'error' : undefined} {...(item.error ? errorStyle : {})}>
                  {Glyph ? <Glyph aria-hidden size={16} /> : null}
                  {item.label}
                </Menu.Item>
              );
            })}
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>
  );
});
