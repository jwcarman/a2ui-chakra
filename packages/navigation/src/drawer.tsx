import {useState} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {Box, Button, Drawer, Portal} from '@chakra-ui/react';
import {toText} from '@jwcarman/a2ui-chakra';
import {LuX} from 'react-icons/lu';
import {DrawerApi} from './catalog/apis';
import {one} from './shared';

const PLACEMENTS = new Set(['start', 'end', 'bottom']);

/** Where the drawer slides in from; "end" unless a known placement is given. */
const placementOf = (v: unknown): 'start' | 'end' | 'bottom' => (typeof v === 'string' && PLACEMENTS.has(v) ? (v as 'start' | 'end' | 'bottom') : 'end');

/** Secondary detail that slides in when the trigger is clicked, like the basic Modal but for longer content. */
export const ChakraDrawer = createComponentImplementation(DrawerApi, ({props, buildChild}) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Box display="inline-block" onClick={() => setOpen(true)}>
        {one(props.trigger, buildChild)}
      </Box>
      <Drawer.Root open={open} onOpenChange={e => setOpen(e.open)} placement={placementOf(props.placement)} size="md">
        <Portal>
          <Drawer.Backdrop />
          <Drawer.Positioner>
            <Drawer.Content>
              <Drawer.Header>
                <Drawer.Title>{toText(props.title)}</Drawer.Title>
              </Drawer.Header>
              <Drawer.Body>{one(props.child, buildChild)}</Drawer.Body>
              <Drawer.CloseTrigger asChild>
                <Button variant="ghost" size="sm" position="absolute" top="2" insetEnd="2" aria-label="Close">
                  <LuX />
                </Button>
              </Drawer.CloseTrigger>
            </Drawer.Content>
          </Drawer.Positioner>
        </Portal>
      </Drawer.Root>
    </>
  );
});
