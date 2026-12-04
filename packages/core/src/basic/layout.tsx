// Layout components of the basic catalog, written against the component APIs that ship in @a2ui/web_core so the
// protocol contract is unchanged. Chakra defaults only; the accent is inherited from a colorPalette on a wrapper.
import {Fragment, useState, type ReactNode} from 'react';
import {createComponentImplementation, useA2uiSurface} from '@a2ui/react';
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

// A child's `weight` is a property of the child's own component, but only its parent knows it sits in a flex
// container, so Row, Column and List wrap each weighted child in a flex item that grows by that factor. The ids in
// `props.children` are render tokens, so the component ids come from the parent's raw `children` property, in order.
function WeightedKids({raw, list, build}: {raw: unknown; list: unknown; build: Build}) {
  const surface = useA2uiSurface();
  const kids = Array.isArray(list) ? (list as Kid[]) : [];
  const rawKids = Array.isArray(raw) ? (raw as unknown[]) : [];
  return kids.map((c, i) => {
    const r = rawKids[i];
    const componentId = typeof r === 'string' ? r : (r as {componentId?: string} | undefined)?.componentId;
    const weight = (componentId ? surface?.componentsModel.get(componentId)?.properties.weight : undefined) as unknown;
    const key = typeof c === 'string' ? c : `${c.basePath ?? ''}/${c.id}`;
    return typeof weight === 'number' && weight > 0
      ? <Box key={key} flexGrow={weight} flexBasis="0" minW="0">{one(c, build)}</Box>
      : <Fragment key={key}>{one(c, build)}</Fragment>;
  });
}
const flexKids = (context: {componentModel: {properties: Record<string, unknown>}}, list: unknown, build: Build) => (
  <WeightedKids raw={context.componentModel.properties.children} list={list} build={build} />
);

const JUSTIFY: Record<string, string> = {
  start: 'flex-start', center: 'center', end: 'flex-end', spaceBetween: 'space-between', spaceAround: 'space-around', spaceEvenly: 'space-evenly', stretch: 'stretch',
};
const ALIGN: Record<string, string> = {start: 'flex-start', center: 'center', end: 'flex-end', stretch: 'stretch'};

// ---- layout -----------------------------------------------------------------
export const ChakraColumn = createComponentImplementation(ColumnApi, ({props, buildChild, context}) => (
  <Flex direction="column" gap="3" justify={JUSTIFY[props.justify ?? 'start']} align={ALIGN[props.align ?? 'stretch']}>
    {flexKids(context, props.children, buildChild)}
  </Flex>
));

export const ChakraRow = createComponentImplementation(RowApi, ({props, buildChild, context}) => (
  <Flex direction="row" gap="3" justify={JUSTIFY[props.justify ?? 'start']} align={ALIGN[props.align ?? 'stretch']} wrap="wrap">
    {flexKids(context, props.children, buildChild)}
  </Flex>
));

export const ChakraList = createComponentImplementation(ListApi, ({props, buildChild, context}) => (
  <Flex direction={props.direction === 'horizontal' ? 'row' : 'column'} gap="3" align={ALIGN[props.align ?? 'stretch']} overflow={props.direction === 'horizontal' ? 'auto' : undefined}>
    {flexKids(context, props.children, buildChild)}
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

