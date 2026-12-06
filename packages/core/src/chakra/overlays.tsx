import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {Box, Button, Dialog, Drawer, Flex, Portal} from '@chakra-ui/react';
import type {ButtonProps} from '@chakra-ui/react';
import {LuX} from 'react-icons/lu';
import {DialogApi, DrawerApi} from '../catalog/chakra/overlays';
import {many, one} from './children';
import {useBoundPath} from './node';
import {OverlayTriggerContext} from './trigger';
import type {TriggerProps} from './trigger';
import type {Build, Kid} from './children';
import {optionalText} from './inputs/shared';
import type {ViewProps} from './view';

// Dialog and Drawer stay closed until their trigger (a Button elsewhere in the surface) is pressed. The trigger is
// rendered in place; the overlay itself renders in a portal.

const CloseOverlayContext = createContext<(() => void) | undefined>(undefined);

/**
 * The content of the Dialog or Drawer a component is in. A popup inside one (the list of a Select, MultiSelect or Menu)
 * portals here rather than to the page's body, so picking from it is a click inside the overlay, not outside it. The
 * catalog's Dialog and Drawer provide it; an app that shows surfaces in its own Chakra Dialog or Drawer provides it around
 * the content: `<Dialog.Content ref={content}><OverlayContentContext.Provider value={content}>…`.
 */
export const OverlayContentContext = createContext<RefObject<HTMLDivElement | null> | undefined>(undefined);

/**
 * Closes the Dialog or Drawer this component is inside (the innermost one), or undefined outside any overlay. For an
 * app's own components, such as a form that closes its Dialog once its command succeeds. It sends nothing to the agent.
 */
export const useCloseOverlay = (): (() => void) | undefined => useContext(CloseOverlayContext);

/** The close button; `Dialog.CloseTrigger` and `Drawer.CloseTrigger` hand it their props (`onClick`, ref) through `asChild`. */
function CloseButton(props: Readonly<ButtonProps>) {
  return (
    <Button {...props} variant="ghost" size="sm" position="absolute" top="2" insetEnd="2" aria-label="Close">
      <LuX />
    </Button>
  );
}

/** The footer holding the action buttons, or nothing when there are none. */
function footerOf(actions: unknown, buildChild: Build, onPress: (() => void) | undefined): ReactNode {
  const buttons = many(actions as Kid[] | undefined, buildChild);
  // A press bubbles up here after the button has sent its own action, so the overlay closes once it has fired. Only a
  // press on an enabled button counts: a click in the gaps, or on a disabled button's message, closes nothing.
  const onClick = (e: MouseEvent<HTMLElement>) => {
    const button = (e.target as Element).closest('button');
    if (button !== null && !button.disabled && e.currentTarget.contains(button)) onPress?.();
  };
  return buttons.length ? (
    <Flex gap="2" wrap="wrap" justify="flex-end" onClick={onPress ? onClick : undefined}>
      {buttons}
    </Flex>
  ) : null;
}

/**
 * The overlay's trigger, rendered in place. A Button takes the overlay's trigger props and opens it itself; any other
 * trigger (the basic catalog's Modal allows one) opens it through the wrapper, on a click no Button handled.
 */
function TriggerOf({
  trigger,
  buildChild,
  props,
  open,
}: Readonly<{trigger: unknown; buildChild: Build; props: TriggerProps; open: () => void}>) {
  return (
    <Box display="contents" onClick={e => (e.defaultPrevented ? undefined : open())}>
      <OverlayTriggerContext.Provider value={props}>{one(trigger as Kid, buildChild)}</OverlayTriggerContext.Provider>
    </Box>
  );
}

type OpenProps = {open?: unknown; setOpen?: (open: boolean) => void};

/**
 * Whether the overlay is open, and how to open or close it. It starts from `open` and follows it when it changes, so a
 * bound path opens and closes the overlay; every change the user makes is written back through `setOpen`. `bound` is
 * true when `open` is bound to a path: then the path's owner decides when the overlay closes.
 */
function useOpen(props: OpenProps): {open: boolean; setOpen: (open: boolean) => void; bound: boolean} {
  const given = props.open === true;
  const [localOpen, setLocalOpen] = useState(given);
  const [seen, setSeen] = useState(given);
  if (seen !== given) {
    setSeen(given);
    setLocalOpen(given);
  }
  const write = props.setOpen;
  const setOpen = useCallback(
    (next: boolean) => {
      setLocalOpen(next);
      write?.(next);
    },
    [write],
  );
  const bound = useBoundPath('open') !== undefined;
  return {open: localOpen, setOpen, bound};
}

/** A centred window over the page. */
export const DialogView = ({props, buildChild}: ViewProps<typeof DialogApi>) => {
  const {open, setOpen, bound} = useOpen(props);
  const close = useCallback(() => setOpen(false), [setOpen]);
  const titleText = optionalText(props.title);
  const descriptionText = optionalText(props.description);
  const footer = footerOf(props.actions, buildChild, bound ? undefined : close);
  const content = useRef<HTMLDivElement>(null);
  return (
    <Dialog.Root open={open} onOpenChange={e => setOpen(e.open)} placement="center" scrollBehavior="inside">
      <Dialog.Context>
        {api => (
          <TriggerOf
            trigger={props.trigger}
            buildChild={buildChild}
            props={api.getTriggerProps() as TriggerProps}
            open={() => setOpen(true)}
          />
        )}
      </Dialog.Context>
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content ref={content}>
            <OverlayContentContext.Provider value={content}>
              <CloseOverlayContext.Provider value={close}>
                {titleText === undefined && descriptionText === undefined ? null : (
                  <Dialog.Header flexDirection="column" alignItems="flex-start" gap="1">
                    {titleText === undefined ? null : <Dialog.Title>{titleText}</Dialog.Title>}
                    {descriptionText === undefined ? null : <Dialog.Description>{descriptionText}</Dialog.Description>}
                  </Dialog.Header>
                )}
                <Dialog.Body pt={titleText === undefined && descriptionText === undefined ? '6' : undefined}>
                  {one(props.child as Kid, buildChild)}
                </Dialog.Body>
                {footer === null ? null : <Dialog.Footer>{footer}</Dialog.Footer>}
                <Dialog.CloseTrigger asChild>
                  <CloseButton />
                </Dialog.CloseTrigger>
              </CloseOverlayContext.Provider>
            </OverlayContentContext.Provider>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
};

export const ChakraDialog = createComponentImplementation(DialogApi, DialogView);

const PLACEMENTS = new Set(['start', 'end', 'bottom']);

/** Where the drawer slides in from; "end" unless a known placement is given. */
const placementOf = (v: unknown): 'start' | 'end' | 'bottom' =>
  typeof v === 'string' && PLACEMENTS.has(v) ? (v as 'start' | 'end' | 'bottom') : 'end';

/** A panel that slides in from an edge. */
export const ChakraDrawer = createComponentImplementation(DrawerApi, ({props, buildChild}) => {
  const {open, setOpen, bound} = useOpen(props);
  const close = useCallback(() => setOpen(false), [setOpen]);
  const titleText = optionalText(props.title);
  const descriptionText = optionalText(props.description);
  const footer = footerOf(props.actions, buildChild, bound ? undefined : close);
  const content = useRef<HTMLDivElement>(null);
  return (
    <Drawer.Root open={open} onOpenChange={e => setOpen(e.open)} placement={placementOf(props.placement)} size="md">
      <Drawer.Context>
        {api => (
          <TriggerOf
            trigger={props.trigger}
            buildChild={buildChild}
            props={api.getTriggerProps() as TriggerProps}
            open={() => setOpen(true)}
          />
        )}
      </Drawer.Context>
      <Portal>
        <Drawer.Backdrop />
        <Drawer.Positioner>
          <Drawer.Content ref={content}>
            <OverlayContentContext.Provider value={content}>
              <CloseOverlayContext.Provider value={close}>
                {titleText === undefined && descriptionText === undefined ? null : (
                  <Drawer.Header flexDirection="column" alignItems="flex-start" gap="1">
                    {titleText === undefined ? null : <Drawer.Title>{titleText}</Drawer.Title>}
                    {descriptionText === undefined ? null : <Drawer.Description>{descriptionText}</Drawer.Description>}
                  </Drawer.Header>
                )}
                <Drawer.Body>{one(props.child as Kid, buildChild)}</Drawer.Body>
                {footer === null ? null : <Drawer.Footer>{footer}</Drawer.Footer>}
                <Drawer.CloseTrigger asChild>
                  <CloseButton />
                </Drawer.CloseTrigger>
              </CloseOverlayContext.Provider>
            </OverlayContentContext.Provider>
          </Drawer.Content>
        </Drawer.Positioner>
      </Portal>
    </Drawer.Root>
  );
});

export const OVERLAYS_UI = [ChakraDialog, ChakraDrawer];
