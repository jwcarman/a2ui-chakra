// Layout components of the basic catalog, written against the component APIs that ship in @a2ui/web_core so the
// protocol contract is unchanged. Chakra defaults only; the accent is inherited from a colorPalette on a wrapper.
import {Fragment, useCallback, useState, type ReactNode} from 'react';
import {createComponentImplementation, useSignalValue} from '@a2ui/react';
import type {NodeBuildChild, NodeViewProps, ReactComponentImplementation} from '@a2ui/react';
import {ResolvedBinding} from '@a2ui/web_core';
import type {ComponentNode} from '@a2ui/web_core';
import {CardApi, ColumnApi, DividerApi, ListApi, ModalApi, RowApi, TabsApi} from '@a2ui/web_core/catalogs/basic/v1';
import {Box, Button, Card, Dialog, Flex, Portal, Separator, Tabs} from '@chakra-ui/react';
import {LuX} from 'react-icons/lu';

// A child reference is an id, or {id, basePath} for the items of a templated list.
export type Kid = string | {id: string; basePath?: string};
export type Build = (id: string, basePath?: string) => ReactNode;
export const kidId = (c: Kid): string => (typeof c === 'string' ? c : c.id);
export function one(c: Kid | undefined, build: Build): ReactNode {
  if (c == null) return null;
  return typeof c === 'string' ? build(c) : build(c.id, c.basePath);
}
export const many = (list: unknown, build: Build) =>
  (Array.isArray(list) ? (list as Kid[]) : []).map(c => (
    <Fragment key={typeof c === 'string' ? c : `${c.basePath ?? ''}/${c.id}`}>{one(c, build)}</Fragment>
  ));

// A child's `weight` is a property of the child's own component, but only its parent knows it sits in a flex
// container. Row, Column and List therefore render through the node-based `view` of @a2ui/react, which hands the
// parent each child as a live node, and wrap a weighted child in a flex item that grows by that factor.
function WeightedChild({node, axis, children}: Readonly<{node: ComponentNode; axis: 'row' | 'column'; children: ReactNode}>) {
  const resolved = useSignalValue(node.props) as Record<string, unknown> | undefined;
  const raw = resolved?.weight;
  const weight = raw instanceof ResolvedBinding ? (raw.value as unknown) : raw;
  if (typeof weight !== 'number' || Number.isNaN(weight) || weight <= 0) return <>{children}</>;
  return <Box flexGrow={weight} flexBasis="0" minW={axis === 'row' ? '0' : undefined} minH={axis === 'column' ? '0' : undefined}>{children}</Box>;
}

/** Adds weight handling to a layout implementation; `axisOf` says which way its children are laid out. */
function withWeight(base: ReactComponentImplementation, axisOf: (props: Record<string, unknown>) => 'row' | 'column'): ReactComponentImplementation {
  const BaseView = base.view;
  if (!BaseView) throw new Error(`${base.name} has no node view`);
  const View = ({node, buildChild}: NodeViewProps) => {
    const resolved = useSignalValue(node.props) as Record<string, unknown> | undefined;
    const direction = resolved?.direction instanceof ResolvedBinding ? (resolved.direction.value as unknown) : resolved?.direction;
    const axis = axisOf({direction});
    const build = useCallback<NodeBuildChild>(
      (child, basePath) => (typeof child === 'string' ? buildChild(child, basePath) : <WeightedChild node={child} axis={axis}>{buildChild(child, basePath)}</WeightedChild>),
      [buildChild, axis],
    );
    return <BaseView node={node} buildChild={build} />;
  };
  View.displayName = `${base.name}.weighted`;
  return {...base, view: View};
}

const JUSTIFY: Record<string, string> = {
  start: 'flex-start', center: 'center', end: 'flex-end', spaceBetween: 'space-between', spaceAround: 'space-around', spaceEvenly: 'space-evenly', stretch: 'stretch',
};
const ALIGN: Record<string, string> = {start: 'flex-start', center: 'center', end: 'flex-end', stretch: 'stretch'};

// ---- layout -----------------------------------------------------------------
export const ChakraColumn = withWeight(createComponentImplementation(ColumnApi, ({props, buildChild}) => (
  <Flex direction="column" gap="3" justify={JUSTIFY[props.justify ?? 'start']} align={ALIGN[props.align ?? 'stretch']}>
    {many(props.children, buildChild)}
  </Flex>
)), () => 'column');

export const ChakraRow = withWeight(createComponentImplementation(RowApi, ({props, buildChild}) => (
  <Flex direction="row" gap="3" justify={JUSTIFY[props.justify ?? 'start']} align={ALIGN[props.align ?? 'stretch']} wrap="wrap">
    {many(props.children, buildChild)}
  </Flex>
)), () => 'row');

export const ChakraList = withWeight(createComponentImplementation(ListApi, ({props, buildChild}) => (
  <Flex direction={props.direction === 'horizontal' ? 'row' : 'column'} gap="3" align={ALIGN[props.align ?? 'stretch']} overflow={props.direction === 'horizontal' ? 'auto' : undefined}>
    {many(props.children, buildChild)}
  </Flex>
)), p => (p.direction === 'horizontal' ? 'row' : 'column'));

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
        {tabs.map((t, i) => <Tabs.Trigger key={kidId(t.child)} value={String(i)}>{t.title}</Tabs.Trigger>)}
      </Tabs.List>
      {tabs.map((t, i) => <Tabs.Content key={kidId(t.child)} value={String(i)}>{one(t.child, buildChild)}</Tabs.Content>)}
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

