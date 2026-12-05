import {useCallback, useContext, useState, type ReactNode} from 'react';
import {createComponentImplementation, useSignalValue} from '@a2ui/react';
import type {NodeBuildChild, NodeViewProps, ReactComponentImplementation} from '@a2ui/react';
import {ResolvedBinding} from '@a2ui/web_core';
import type {ComponentNode} from '@a2ui/web_core';
import {Accordion, Box, Card, Flex, Grid, Separator, Span, Tabs} from '@chakra-ui/react';
import {AccordionApi, CardApi, ColumnApi, DividerApi, GridApi, RowApi, TabsApi} from '../catalog/chakra/layout';
import {many, one} from './children';
import {RevealPanelContext} from './form-errors';
import type {Kid} from './children';
import {readList} from './lists';
import {ContainerShell} from './shells';
import {paletteFor, toneFg} from './tone';
import {useHidden} from './visible';
import type {ViewProps} from './view';

// Layout components of the Chakra catalog.

/** The spacing token for a `gap` of the shared size scale; "md" (the default) is the old fixed gap. */
const GAP: Record<string, string> = {sm: '2', md: '3', lg: '5'};
const gapToken = (gap: unknown): string => GAP[String(gap)] ?? '3';

const JUSTIFY: Record<string, string> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  spaceBetween: 'space-between',
  spaceAround: 'space-around',
  spaceEvenly: 'space-evenly',
  stretch: 'stretch',
};
const ALIGN: Record<string, string> = {start: 'flex-start', center: 'center', end: 'flex-end', stretch: 'stretch'};

/** The narrowest a Grid column, or an input sharing a row, becomes before it wraps onto the next line. */
const MIN_COLUMN = '14rem';
/** An input's minimum in a row: a Grid column, or the row's own width when that is narrower (a phone). */
const MIN_INPUT = `min(${MIN_COLUMN}, 100%)`;

/** True for a child that is an input: its component takes a `label` and a bound `value`, as every `defineInput` does. */
function isInputNode(node: ComponentNode): boolean {
  const shape = (node.impl?.schema as {shape?: Record<string, unknown>} | undefined)?.shape;
  return shape !== undefined && 'label' in shape && 'value' in shape;
}

/** Inputs whose label sits beside the control, not above it. */
const INLINE_LABEL = new Set(['Checkbox', 'Switch']);
/** Their control row, as tall as an input box (Chakra's `md` input is `10`), with the control centred in it. */
const INLINE_CONTROL_ROW = {
  '& [data-scope="checkbox"][data-part="root"], & [data-scope="switch"][data-part="root"]': {
    minHeight: '10',
    alignItems: 'center',
  },
};

/**
 * An input in a row. Every input grows from nothing by its weight, an unweighted one by 1, so weights compare; its
 * minimum width, a Grid column's, is where the row wraps. A label beside the control (`inline`) would
 * sit level with the other inputs' labels; instead the field sits at the foot of the row, where theirs end, and its
 * control row is as tall as an input box with the control centred, so the control lines up with their boxes.
 */
function RowInput({grow, inline, children}: Readonly<{grow: number; inline: boolean; children: ReactNode}>) {
  return (
    <Box
      flex={`${grow} 1 0`}
      minW={MIN_INPUT}
      alignSelf={inline ? 'flex-end' : undefined}
      css={inline ? INLINE_CONTROL_ROW : undefined}
    >
      {children}
    </Box>
  );
}

// A child's `weight` is a property of the child's own component, but only its parent knows it sits in a flex
// container. Row and Column therefore render through the node-based `view` of @a2ui/react, which hands the parent each
// child as a live node, and wrap a weighted child in a flex item that grows by that factor.
function WeightedChild({
  node,
  axis,
  children,
}: Readonly<{node: ComponentNode; axis: 'row' | 'column'; children: ReactNode}>) {
  const resolved = useSignalValue(node.props) as Record<string, unknown> | undefined;
  // A hidden child renders nothing; its flex item must go too, or it would still take its share of the row.
  const hidden = useHidden(node);
  if (hidden) return null;
  const raw = resolved?.weight;
  const given = raw instanceof ResolvedBinding ? (raw.value as unknown) : raw;
  const weight = typeof given === 'number' && given > 0 ? given : undefined; // NaN is not > 0
  // An input fills its line, so inputs in a row would stack; they share it instead, by weight, wrapping when narrow.
  if (axis === 'row' && isInputNode(node))
    return (
      <RowInput grow={weight ?? 1} inline={INLINE_LABEL.has(node.type)}>
        {children}
      </RowInput>
    );
  if (weight === undefined) return <>{children}</>;
  // A one-cell grid: the wrapper is what the layout stretches, and its one item fills it, so weighted Cards side by side
  // are as tall as each other. Under a Row aligned to start, center or end, the wrapper takes its child's own height.
  // A minmax(0, 1fr) column lets a wide child (a table) shrink with the wrapper, as it did in a block.
  return (
    <Box
      display="grid"
      gridTemplateColumns="minmax(0, 1fr)"
      flexGrow={weight}
      flexBasis="0"
      minW={axis === 'row' ? '0' : undefined}
      minH={axis === 'column' ? '0' : undefined}
    >
      {children}
    </Box>
  );
}

/**
 * Adds weight handling to a layout implementation; `axisOf` says which way its children are laid out, from its
 * resolved props (the basic catalog's List reads its `direction`).
 */
export function withWeight(
  base: ReactComponentImplementation,
  axisOf: (props: Record<string, unknown>) => 'row' | 'column',
): ReactComponentImplementation {
  const BaseView = base.view;
  if (!BaseView) throw new Error(`${base.name} has no node view`);
  const View = ({node, buildChild}: NodeViewProps) => {
    const resolved = useSignalValue(node.props) as Record<string, unknown> | undefined;
    const direction =
      resolved?.direction instanceof ResolvedBinding ? (resolved.direction.value as unknown) : resolved?.direction;
    const axis = axisOf({direction});
    const build = useCallback<NodeBuildChild>(
      (child, basePath) =>
        typeof child === 'string' ? (
          buildChild(child, basePath)
        ) : (
          <WeightedChild node={child} axis={axis}>
            {buildChild(child, basePath)}
          </WeightedChild>
        ),
      [buildChild, axis],
    );
    return <BaseView node={node} buildChild={build} />;
  };
  View.displayName = `${base.name}.weighted`;
  return {...base, view: View};
}

type LinearLayoutProps = Readonly<{
  direction: 'row' | 'column';
  /** A row that scrolls sideways instead of wrapping onto more lines. */
  scroll?: boolean;
  gap?: unknown;
  justify?: unknown;
  align?: unknown;
  children: ReactNode;
}>;

/** The flex container Row and Column render: a row wraps onto more lines unless it scrolls. */
export function LinearLayout({direction, scroll, gap, justify, align, children}: LinearLayoutProps) {
  const row = direction === 'row';
  const scrolls = row && scroll === true;
  return (
    <Flex
      data-a2ui-layout=""
      direction={direction}
      gap={gapToken(gap)}
      justify={JUSTIFY[typeof justify === 'string' ? justify : 'start']}
      align={ALIGN[typeof align === 'string' ? align : 'stretch']}
      wrap={row && !scrolls ? 'wrap' : 'nowrap'}
      overflowX={scrolls ? 'auto' : undefined}
    >
      {children}
    </Flex>
  );
}

export const ColumnView = ({props, buildChild}: ViewProps<typeof ColumnApi>) => (
  <LinearLayout direction="column" gap={props.gap} justify={props.justify} align={props.align}>
    {many(props.children, buildChild)}
  </LinearLayout>
);

export const RowView = ({props, buildChild}: ViewProps<typeof RowApi>) => (
  <LinearLayout direction="row" gap={props.gap} justify={props.justify} align={props.align}>
    {many(props.children, buildChild)}
  </LinearLayout>
);

export const ChakraColumn = withWeight(createComponentImplementation(ColumnApi, ColumnView), () => 'column');

export const ChakraRow = withWeight(createComponentImplementation(RowApi, RowView), () => 'row');

/** The grid track gap as CSS: the same spacing token the gap renders with. */
const gapVar = (gap: unknown): string => `var(--chakra-spacing-${gapToken(gap)})`;

/**
 * Columns sized by the grid's own width, not the window's, so a grid in a narrow card or side panel still drops to
 * one column. `columns` is a maximum: each track is at least a 1/columns share of the width (less the gaps) and at
 * least MIN_COLUMN. auto-fill keeps empty tracks, so two items in a four-column grid stay tile-width.
 */
export const gridTemplate = (columns: number, gap: unknown = 'md'): string =>
  `repeat(auto-fill, minmax(max(${MIN_COLUMN}, calc((100% - ${columns - 1} * ${gapVar(gap)}) / ${columns})), 1fr))`;

const columnsOf = (value: unknown): number => (value === 3 || value === 4 ? value : 2);

/** Even columns of like items, capped at `columns`. */
export const ChakraGrid = createComponentImplementation(GridApi, ({props, buildChild}) => {
  const columns = columnsOf(props.columns);
  return (
    <Grid
      data-a2ui-grid=""
      data-columns={columns}
      gap={gapToken(props.gap)}
      gridTemplateColumns={gridTemplate(columns, props.gap)}
    >
      {many(props.children, buildChild)}
    </Grid>
  );
});

/** The card's border color: its tone's palette, or the plain border for neutral or no tone. */
const toneBorder = (tone: unknown): string | undefined => (toneFg(tone) ? `${paletteFor(tone)}.emphasized` : undefined);

export const CardView = ({props, buildChild}: ViewProps<typeof CardApi>) => (
  <Card.Root variant="outline" borderColor={toneBorder(props.tone)}>
    <Card.Body>
      <ContainerShell
        title={props.title}
        description={props.description}
        actions={props.actions}
        actionsPlacement={props.actionsPlacement}
        buildChild={buildChild}
      >
        {one(props.child as Kid, buildChild)}
      </ContainerShell>
    </Card.Body>
  </Card.Root>
);

export const ChakraCard = createComponentImplementation(CardApi, CardView);

export const DividerView = ({props}: ViewProps<typeof DividerApi>) => (
  <Separator orientation={props.orientation === 'vertical' ? 'vertical' : 'horizontal'} />
);

export const ChakraDivider = createComponentImplementation(DividerApi, DividerView);

type Section = {title: string; child: string | {id: string; basePath?: string}};

const isSection = (v: unknown): v is Section => {
  if (v == null || typeof v !== 'object') return false;
  const {title, child} = v as Record<string, unknown>;
  if (typeof title !== 'string') return false;
  if (typeof child === 'string') return child !== '';
  return (
    child != null &&
    typeof child === 'object' &&
    typeof (child as {id?: unknown}).id === 'string' &&
    (child as {id: string}).id !== ''
  );
};
const childKey = (s: Section): string => (typeof s.child === 'string' ? s.child : s.child.id);

/** The well-formed sections, each child once (the first wins). */
function sectionsOf(items: unknown): Section[] {
  const seen = new Set<string>();
  return readList(items, isSection).filter(s => {
    const key = childKey(s);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Gives what is inside one panel (a Tab, an Accordion section) a way to bring that panel, and those around it, into view. */
function RevealPanel({
  section,
  show,
  children,
}: Readonly<{section: string; show: (section: string) => void; children: ReactNode}>) {
  const around = useContext(RevealPanelContext);
  const reveal = useCallback(() => {
    around?.();
    show(section);
  }, [around, show, section]);
  return <RevealPanelContext.Provider value={reveal}>{children}</RevealPanelContext.Provider>;
}

export const TabsView = ({props, buildChild}: ViewProps<typeof TabsApi>) => {
  const sections = sectionsOf(props.items);
  const [chosen, setChosen] = useState<string | undefined>(undefined);
  // The tab the user (or a held submit) chose, while it is still there; else the first.
  const value = sections.some(s => childKey(s) === chosen) ? chosen : sections[0] && childKey(sections[0]);
  return (
    <Tabs.Root value={value ?? null} onValueChange={details => setChosen(details.value)}>
      <Tabs.List>
        {sections.map(s => (
          <Tabs.Trigger key={childKey(s)} value={childKey(s)}>
            {s.title}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      {sections.map(s => (
        <Tabs.Content key={childKey(s)} value={childKey(s)}>
          <RevealPanel section={childKey(s)} show={setChosen}>
            {one(s.child, buildChild)}
          </RevealPanel>
        </Tabs.Content>
      ))}
    </Tabs.Root>
  );
};

export const ChakraTabs = createComponentImplementation(TabsApi, TabsView);

/** The open sections once `section` is opened: added to them if several may be open, else alone. */
function opened(current: string[], section: string, multiple: boolean): string[] {
  if (current.includes(section)) return current;
  return multiple ? [...current, section] : [section];
}

/** Sections the user expands. One open at a time unless `multiple`; an open section can be closed again. */
export const ChakraAccordion = createComponentImplementation(AccordionApi, ({props, buildChild}) => {
  const multiple = props.multiple === true;
  const [open, setOpen] = useState<string[]>([]);
  const show = useCallback((section: string) => setOpen(current => opened(current, section, multiple)), [multiple]);
  return (
    <Accordion.Root multiple={multiple} collapsible value={open} onValueChange={details => setOpen(details.value)}>
      {sectionsOf(props.items).map(s => (
        <Accordion.Item key={childKey(s)} value={childKey(s)}>
          <Accordion.ItemTrigger>
            <Span flex="1">{s.title}</Span>
            <Accordion.ItemIndicator />
          </Accordion.ItemTrigger>
          <Accordion.ItemContent>
            <Accordion.ItemBody>
              <RevealPanel section={childKey(s)} show={show}>
                {one(s.child, buildChild)}
              </RevealPanel>
            </Accordion.ItemBody>
          </Accordion.ItemContent>
        </Accordion.Item>
      ))}
    </Accordion.Root>
  );
});

export const LAYOUT_UI = [ChakraRow, ChakraColumn, ChakraGrid, ChakraCard, ChakraTabs, ChakraAccordion, ChakraDivider];
