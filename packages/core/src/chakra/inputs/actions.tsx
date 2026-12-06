import {createContext, useContext, useRef, type ReactNode, type RefObject} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {Button, Fieldset, Menu, Portal, Stack, Text} from '@chakra-ui/react';
import {LuChevronDown} from 'react-icons/lu';
import {ButtonApi, FieldsetApi, FormApi, MenuApi} from '../../catalog/chakra/inputs';
import {many, one} from '../children';
import type {Kid} from '../children';
import {keyed, toText} from '../../text';
import {useA2uiTheme} from '../../theme';
import {useIcon} from '../icon';
import type {IconComponent} from '../../icons';
import {ContainerShell, FieldsetDisabledContext} from '../shells';
import {useOverlayTrigger} from '../trigger';
import {FormErrorsContext, useFormErrorsRegistry} from '../form-errors';
import {resolveChoice} from '../conditional';
import {paletteFor} from '../tone';
import {isComponentNode, peekValue} from '@a2ui/web_core';
import {useComponentNode} from '../node';
import {OverlayContentContext} from '../overlays';
import {actionOf, objects, optionalText, useSendItemAction} from './shared';

// Fieldset groups inputs; Form submits them with its default Button; Button and Menu send actions. They belong to the inputs family, but have no value to write.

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

/**
 * Buttons a host draws in a Form's action row, before the Form's own actions: a host that shows a surface in its own
 * dialog passes its Cancel here, so the dialog has one footer. They are the host's own elements; a2ui sends nothing for
 * them. Provide it around the surface.
 */
export const FormExtraActionsContext = createContext<ReactNode>(null);

/** The component id of the Button that submits the Form a component is in; undefined outside a Form. */
const FormSubmitContext = createContext<string | undefined>(undefined);

/** The element of the Button that submits the Form a component is in, set by that Button; undefined outside a Form. */
const FormSubmitButtonContext = createContext<RefObject<HTMLButtonElement | null> | undefined>(undefined);

/**
 * Presses the submit Button of the Form a component is in, as the browser's implicit submission does from a one-line
 * field: for a control that takes Enter for itself (a DatePicker). Outside a Form it does nothing.
 */
export function usePressFormSubmit(): () => void {
  const button = useContext(FormSubmitButtonContext);
  return () => button?.current?.click();
}

/**
 * A real form. Its `submit` Button is its only submit button, so the browser's implicit submission presses it when the
 * user presses Enter in a one-line field: the press is that Button's own, its action and its checks unchanged. A
 * multiline field, a Select or a control that handles Enter itself (TagsInput) does not submit, as in any HTML form.
 * The form never submits itself: the Button's action is what is sent. While an input inside it has a built-in or parse
 * error, the Button sends nothing: it focuses the first such input and shows its message.
 */
export const ChakraForm = createComponentImplementation(FormApi, ({props, buildChild}) => {
  // `submit` resolves to a node of its own, not the one the Button renders as, so the two are matched by component id.
  const node = useComponentNode();
  const submit = node ? (peekValue(node.props) as Record<string, unknown>).submit : undefined;
  const errors = useFormErrorsRegistry();
  const extra = useContext(FormExtraActionsContext);
  const submitButton = useRef<HTMLButtonElement | null>(null);
  return (
    <form noValidate onSubmit={e => e.preventDefault()}>
      <FormErrorsContext.Provider value={errors}>
        <FormSubmitContext.Provider value={isComponentNode(submit) ? submit.componentId : undefined}>
          <FormSubmitButtonContext.Provider value={submitButton}>
            <ContainerShell
              title={props.title}
              description={props.description}
              actions={props.actions}
              leading={extra}
              buildChild={buildChild}
            >
              {one(props.child as Kid, buildChild)}
            </ContainerShell>
          </FormSubmitButtonContext.Provider>
        </FormSubmitContext.Provider>
      </FormErrorsContext.Provider>
    </form>
  );
});

type ButtonShellProps = Readonly<{
  /** "submit" for the Button that submits its Form; every other Button is a plain button. */
  type?: 'submit' | 'button';
  variant?: unknown;
  tone?: unknown;
  size?: unknown;
  disabled?: boolean;
  onClick: () => void;
  buttonRef?: (element: Element | null) => void;
  children: ReactNode;
}>;

const BUTTON_VARIANT: Record<string, 'solid' | 'outline' | 'ghost'> = {
  solid: 'solid',
  outline: 'outline',
  ghost: 'ghost',
};

/** The one Button look: the variant (outline by default), the tone's palette, the size, and long labels that wrap. */
export function ButtonShell({
  type = 'button',
  variant,
  tone,
  size,
  disabled,
  onClick,
  buttonRef,
  children,
}: ButtonShellProps) {
  const look = BUTTON_VARIANT[String(variant)] ?? 'outline';
  const chosen = resolveChoice(tone);
  const palette = typeof chosen === 'string' ? chosen : 'neutral';
  // An overlay's trigger: its props go on this button, and a press sends the button's own action, then opens the overlay.
  const {onClick: open, ...trigger} = useOverlayTrigger() ?? {};
  return (
    <Button
      {...trigger}
      ref={buttonRef}
      type={type}
      variant={look}
      colorPalette={palette === 'neutral' && look === 'solid' ? undefined : paletteFor(palette)}
      size={BUTTON_SIZE[String(size)] ?? 'md'}
      disabled={disabled === true}
      onClick={e => {
        onClick();
        if (open === undefined) return;
        open(e);
        e.preventDefault(); // handled: the overlay's fallback for a trigger that is not a Button leaves it alone
      }}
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
export const ChakraButton = createComponentImplementation(
  ButtonApi,
  ({props, accessibilityRef, validationErrorsRef}) => {
    const Glyph = useIcon(props.icon);
    const submitId = useContext(FormSubmitContext);
    const ownId = useComponentNode()?.componentId;
    const submits = submitId !== undefined && submitId === ownId;
    const formErrors = useContext(FormErrorsContext);
    const submitButton = useContext(FormSubmitButtonContext);
    const press = () => {
      // A Form's submit is held while an input in it has a built-in error: that input is shown instead.
      const held = submits ? formErrors?.first() : undefined;
      if (held === undefined) {
        actionOf(props.action)?.();
        return;
      }
      held.reveal();
      held.focus();
    };
    const failing = props.isValid === false;
    const message = failing ? props.validationErrors?.[0] : undefined;
    return (
      <Stack gap="1" align="flex-start" maxW="100%">
        <ButtonShell
          type={submits ? 'submit' : 'button'}
          variant={props.variant}
          tone={props.tone}
          size={props.size}
          disabled={props.disabled === true || failing}
          onClick={press}
          buttonRef={element => {
            accessibilityRef?.(element);
            if (submits && submitButton) submitButton.current = element as HTMLButtonElement | null;
          }}
        >
          {Glyph ? <Glyph aria-hidden size={16} /> : null}
          {toText(props.label)}
        </ButtonShell>
        <div ref={validationErrorsRef}>
          {message ? (
            <Text textStyle="xs" color="fg.error">
              {message}
            </Text>
          ) : null}
        </div>
      </Stack>
    );
  },
);

type Entry = {label: string; icon?: string; action?: unknown; error: boolean};

/** Error items use the red palette; the rest inherit the app's palette. */
const errorStyle = {colorPalette: 'red', color: 'colorPalette.fg', _highlighted: {bg: 'colorPalette.subtle'}} as const;

/** Several actions behind one button. Choosing an item sends its action. Items without a label are skipped. */
export const ChakraMenu = createComponentImplementation(MenuApi, ({props}) => {
  const icons = useA2uiTheme().icons as Partial<Record<string, IconComponent>>;
  const entries = keyed(
    objects(props.items).flatMap((i): Entry[] => {
      const label = toText(i.label).trim();
      return label
        ? [{label, icon: typeof i.icon === 'string' ? i.icon : undefined, action: i.action, error: i.tone === 'error'}]
        : [];
    }),
  );
  const byValue = new Map(entries.map(({key, item}) => [key, item]));
  const send = useSendItemAction();
  // In a Dialog or Drawer the list opens inside it, so choosing an item is not a click outside the overlay.
  const overlay = useContext(OverlayContentContext);
  return (
    <Menu.Root onSelect={d => send(byValue.get(d.value)?.action)}>
      <Menu.Trigger asChild>
        <Button variant="outline" alignSelf="flex-start">
          {toText(props.label)}
          <LuChevronDown />
        </Button>
      </Menu.Trigger>
      <Portal container={overlay}>
        <Menu.Positioner>
          <Menu.Content>
            {entries.map(({key, item}) => {
              const Glyph = item.icon !== undefined && Object.hasOwn(icons, item.icon) ? icons[item.icon] : undefined;
              return (
                <Menu.Item
                  key={key}
                  value={key}
                  data-tone={item.error ? 'error' : undefined}
                  {...(item.error ? errorStyle : {})}
                >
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
