// Layout components of the basic catalog, written against the component APIs that ship in @a2ui/web_core so the
// protocol contract is unchanged. Chakra defaults only; the accent is inherited from a colorPalette on a wrapper.
import {Fragment, useState, type ReactNode} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {CardApi, ColumnApi, DividerApi, ListApi, ModalApi, RowApi, TabsApi} from '@a2ui/web_core/catalogs/basic/v1';
import {Box, Button, Card, Dialog, Flex, Portal, Separator, Tabs} from '@chakra-ui/react';
import {LuX} from 'react-icons/lu';

// A child reference is an id, or {id, basePath} for the items of a templated list.
export type Kid = string | {id: string; basePath?: string};
export type Build = (id: string, basePath?: string) => ReactNode;
export const one = (c: Kid | undefined, build: Build) => (c == null ? null : typeof c === 'string' ? build(c) : build(c.id, c.basePath));
export const many = (list: unknown, build: Build) =>
  (Array.isArray(list) ? (list as Kid[]) : []).map(c => (
    <Fragment key={typeof c === 'string' ? c : `${c.basePath ?? ''}/${c.id}`}>{one(c, build)}</Fragment>
  ));

const JUSTIFY: Record<string, string> = {
  start: 'flex-start', center: 'center', end: 'flex-end', spaceBetween: 'space-between', spaceAround: 'space-around', spaceEvenly: 'space-evenly', stretch: 'stretch',
};
const ALIGN: Record<string, string> = {start: 'flex-start', center: 'center', end: 'flex-end', stretch: 'stretch'};

// ---- layout -----------------------------------------------------------------
export const ChakraColumn = createComponentImplementation(ColumnApi, ({props, buildChild}) => (
  <Flex direction="column" gap="3" justify={JUSTIFY[props.justify ?? 'start']} align={ALIGN[props.align ?? 'stretch']}>
    {many(props.children, buildChild)}
  </Flex>
));

export const ChakraRow = createComponentImplementation(RowApi, ({props, buildChild}) => (
  <Flex direction="row" gap="3" justify={JUSTIFY[props.justify ?? 'start']} align={ALIGN[props.align ?? 'stretch']} wrap="wrap">
    {many(props.children, buildChild)}
  </Flex>
));

export const ChakraList = createComponentImplementation(ListApi, ({props, buildChild}) => (
  <Flex direction={props.direction === 'horizontal' ? 'row' : 'column'} gap="3" align={ALIGN[props.align ?? 'stretch']} overflow={props.direction === 'horizontal' ? 'auto' : undefined}>
    {many(props.children, buildChild)}
  </Flex>
));

export const ChakraCard = createComponentImplementation(CardApi, ({props, buildChild}) => (
  <Card.Root variant="outline">
    <Card.Body>{one(props.child as Kid, buildChild)}</Card.Body>
  </Card.Root>
));

export const ChakraDivider = createComponentImplementation(DividerApi, ({props}) => (
  <Separator orientation={props.axis === 'vertical' ? 'vertical' : 'horizontal'} />
));

export const ChakraTabs = createComponentImplementation(TabsApi, ({props, buildChild}) => {
  const tabs = (props.tabs ?? []) as {title: string; child: Kid}[];
  return (
    <Tabs.Root defaultValue="0">
      <Tabs.List>
        {tabs.map((t, i) => <Tabs.Trigger key={i} value={String(i)}>{t.title}</Tabs.Trigger>)}
      </Tabs.List>
      {tabs.map((t, i) => <Tabs.Content key={i} value={String(i)}>{one(t.child, buildChild)}</Tabs.Content>)}
    </Tabs.Root>
  );
});

export const ChakraModal = createComponentImplementation(ModalApi, ({props, buildChild}) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Box display="inline-block" onClick={() => setOpen(true)}>{one(props.trigger as Kid, buildChild)}</Box>
      <Dialog.Root open={open} onOpenChange={e => setOpen(e.open)} placement="center">
        <Portal>
          <Dialog.Backdrop />
          <Dialog.Positioner>
            <Dialog.Content>
              <Dialog.Body pt="6">{one(props.content as Kid, buildChild)}</Dialog.Body>
              <Dialog.CloseTrigger asChild>
                <Button variant="ghost" size="sm" position="absolute" top="2" right="2" aria-label="Close"><LuX /></Button>
              </Dialog.CloseTrigger>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </>
  );
});

