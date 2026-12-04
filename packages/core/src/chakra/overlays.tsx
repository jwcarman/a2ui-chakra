import {useState} from 'react';
import type {ReactNode} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {Box, Button, Dialog, Drawer, Flex, Portal} from '@chakra-ui/react';
import type {ButtonProps} from '@chakra-ui/react';
import {LuX} from 'react-icons/lu';
import {DialogApi, DrawerApi} from '../catalog/chakra/overlays';
import {many, one} from '../basic/layout';
import type {Build, Kid} from '../basic/layout';
import {optionalText} from './inputs/shared';

// Dialog and Drawer stay closed until their trigger (a Button elsewhere in the surface) is pressed. The trigger is
// rendered in place; the overlay itself renders in a portal.

/** The text of a title or description, or undefined when there is none. */
const textOrNothing = (v: unknown) => optionalText(v);

/** The trigger, wrapped so a press anywhere on it opens the overlay. */
function Trigger({trigger, buildChild, onOpen}: Readonly<{trigger: unknown; buildChild: Build; onOpen: () => void}>) {
  return (
    <Box display="inline-block" onClick={onOpen}>
      {one(trigger as Kid, buildChild)}
    </Box>
  );
}

/** The close button; `Dialog.CloseTrigger` and `Drawer.CloseTrigger` hand it their props (`onClick`, ref) through `asChild`. */
function CloseButton(props: ButtonProps) {
  return (
    <Button {...props} variant="ghost" size="sm" position="absolute" top="2" insetEnd="2" aria-label="Close">
      <LuX />
    </Button>
  );
}

/** The footer holding the action buttons, or nothing when there are none. */
function footerOf(actions: unknown, buildChild: Build): ReactNode {
  const buttons = many(actions as Kid[] | undefined, buildChild);
  return buttons.length ? <Flex gap="2" wrap="wrap">{buttons}</Flex> : null;
}

/** A centred window over the page. */
export const ChakraDialog = createComponentImplementation(DialogApi, ({props, buildChild}) => {
  const [open, setOpen] = useState(false);
  const titleText = textOrNothing(props.title);
  const descriptionText = textOrNothing(props.description);
  const footer = footerOf(props.actions, buildChild);
  return (
    <>
      <Trigger trigger={props.trigger} buildChild={buildChild} onOpen={() => setOpen(true)} />
      <Dialog.Root open={open} onOpenChange={e => setOpen(e.open)} placement="center" scrollBehavior="inside">
        <Portal>
          <Dialog.Backdrop />
          <Dialog.Positioner>
            <Dialog.Content>
              {titleText === undefined && descriptionText === undefined ? null : (
                <Dialog.Header flexDirection="column" alignItems="flex-start" gap="1">
                  {titleText === undefined ? null : <Dialog.Title>{titleText}</Dialog.Title>}
                  {descriptionText === undefined ? null : <Dialog.Description>{descriptionText}</Dialog.Description>}
                </Dialog.Header>
              )}
              <Dialog.Body pt={titleText === undefined && descriptionText === undefined ? '6' : undefined}>{one(props.child as Kid, buildChild)}</Dialog.Body>
              {footer === null ? null : <Dialog.Footer justifyContent="flex-start">{footer}</Dialog.Footer>}
              <Dialog.CloseTrigger asChild>
                <CloseButton />
              </Dialog.CloseTrigger>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </>
  );
});

const PLACEMENTS = new Set(['start', 'end', 'bottom']);

/** Where the drawer slides in from; "end" unless a known placement is given. */
const placementOf = (v: unknown): 'start' | 'end' | 'bottom' => (typeof v === 'string' && PLACEMENTS.has(v) ? (v as 'start' | 'end' | 'bottom') : 'end');

/** A panel that slides in from an edge. */
export const ChakraDrawer = createComponentImplementation(DrawerApi, ({props, buildChild}) => {
  const [open, setOpen] = useState(false);
  const titleText = textOrNothing(props.title);
  const descriptionText = textOrNothing(props.description);
  const footer = footerOf(props.actions, buildChild);
  return (
    <>
      <Trigger trigger={props.trigger} buildChild={buildChild} onOpen={() => setOpen(true)} />
      <Drawer.Root open={open} onOpenChange={e => setOpen(e.open)} placement={placementOf(props.placement)} size="md">
        <Portal>
          <Drawer.Backdrop />
          <Drawer.Positioner>
            <Drawer.Content>
              {titleText === undefined && descriptionText === undefined ? null : (
                <Drawer.Header flexDirection="column" alignItems="flex-start" gap="1">
                  {titleText === undefined ? null : <Drawer.Title>{titleText}</Drawer.Title>}
                  {descriptionText === undefined ? null : <Drawer.Description>{descriptionText}</Drawer.Description>}
                </Drawer.Header>
              )}
              <Drawer.Body>{one(props.child as Kid, buildChild)}</Drawer.Body>
              {footer === null ? null : <Drawer.Footer justifyContent="flex-start">{footer}</Drawer.Footer>}
              <Drawer.CloseTrigger asChild>
                <CloseButton />
              </Drawer.CloseTrigger>
            </Drawer.Content>
          </Drawer.Positioner>
        </Portal>
      </Drawer.Root>
    </>
  );
});

export const OVERLAYS_UI = [ChakraDialog, ChakraDrawer];
