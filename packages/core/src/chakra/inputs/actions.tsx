import {useContext, type ReactNode} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {Button, Fieldset, Menu, Portal, Stack, Text} from '@chakra-ui/react';
import {LuChevronDown} from 'react-icons/lu';
import {ButtonApi, FieldsetApi, MenuApi} from '../../catalog/chakra/inputs';
import {many} from '../children';
import type {Kid} from '../children';
import {keyed, toText} from '../../text';
import {useA2uiTheme} from '../../theme';
import type {IconComponent} from '../../icons';
import {FieldsetDisabledContext} from '../shells';
import {paletteFor} from '../tone';
import {actionOf, objects, optionalText, sendItemAction} from './shared';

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

type ButtonShellProps = Readonly<{
  variant?: unknown;
  tone?: unknown;
  size?: unknown;
  disabled?: boolean;
  onClick: () => void;
  buttonRef?: (element: Element | null) => void;
  children: ReactNode;
}>;

const BUTTON_VARIANT: Record<string, 'solid' | 'outline' | 'ghost'> = {solid: 'solid', outline: 'outline', ghost: 'ghost'};

/** The one Button look: the variant (outline by default), the tone's palette, the size, and long labels that wrap. */
export function ButtonShell({variant, tone, size, disabled, onClick, buttonRef, children}: ButtonShellProps) {
  const look = BUTTON_VARIANT[String(variant)] ?? 'outline';
  const palette = typeof tone === 'string' ? tone : 'neutral';
  return (
    <Button
      ref={buttonRef}
      variant={look}
      colorPalette={palette === 'neutral' && look === 'solid' ? undefined : paletteFor(palette)}
      size={BUTTON_SIZE[String(size)] ?? 'md'}
      disabled={disabled === true}
      onClick={onClick}
      whiteSpace="normal" // long labels wrap instead of running off a narrow screen
      textAlign="start"
      maxW="100%"
      alignSelf="flex-start" // a Button is as wide as its label, even inside a Column that stretches its children
    >
      {children}
    </Button>
  );
}

/**
 * A button that sends its action. `disabled` blocks it, and so does a failing `@checks` rule, whose message shows
 * under the button (a form's submit that waits for valid fields). The tone picks the colour palette.
 */
export const ChakraButton = createComponentImplementation(ButtonApi, ({props, accessibilityRef, validationErrorsRef}) => {
  const Glyph = useIcon(props.icon);
  const failing = props.isValid === false;
  const message = failing ? props.validationErrors?.[0] : undefined;
  return (
    <Stack gap="1" align="flex-start" maxW="100%">
      <ButtonShell variant={props.variant} tone={props.tone} size={props.size} disabled={props.disabled === true || failing} onClick={() => actionOf(props.action)?.()} buttonRef={accessibilityRef}>
        {Glyph ? <Glyph aria-hidden size={16} /> : null}
        {toText(props.label)}
      </ButtonShell>
      <div ref={validationErrorsRef}>{message ? <Text textStyle="xs" color="fg.error">{message}</Text> : null}</div>
    </Stack>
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
  const send = (action: unknown) => void sendItemAction(context, action);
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
