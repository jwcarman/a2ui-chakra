import {z} from 'zod';
import {CommonSchemas as C} from '@a2ui/web_core/v1_0';
import type {ComponentApi} from '../define';
import {COMMON, ORIENTATION, SIZE, TONE, childItems, conditional, defineContainer} from './rules';

// The layout family: containers that arrange other components. Only Zod schemas live here (no React).

const GAP = SIZE.optional().describe('The space between children: "sm", "md" (default) or "lg".');
const JUSTIFY = z
  .enum(['start', 'center', 'end', 'spaceBetween', 'spaceAround', 'spaceEvenly', 'stretch'])
  .optional()
  .describe(
    'How children are spread along the main axis (default "start"). Use "spaceBetween" to push items to the edges.',
  );
const ALIGN = z
  .enum(['start', 'center', 'end', 'stretch'])
  .optional()
  .describe('How children line up across the main axis (default "stretch").');

export const RowApi = {
  name: 'Row',
  schema: z
    .object({
      children: C.ChildList.describe(
        'The children, side by side: ids of components, or a template that makes one child per item of a data list.',
      ),
      gap: GAP,
      align: ALIGN,
      justify: JUSTIFY,
      ...COMMON,
    })
    .strict()
    .describe('Arranges its children in a horizontal row that wraps when it runs out of space.'),
};

export const ColumnApi = {
  name: 'Column',
  schema: z
    .object({
      children: C.ChildList.describe(
        'The children, stacked top to bottom: ids of components, or a template that makes one child per item of a data list.',
      ),
      gap: GAP,
      align: ALIGN,
      justify: JUSTIFY,
      ...COMMON,
    })
    .strict()
    .describe('Stacks its children vertically.'),
};

export const GridApi = {
  name: 'Grid',
  schema: z
    .object({
      children: C.ChildList.describe('The items, all of the same kind: tiles, cards, short summaries.'),
      columns: z
        .union([z.literal(2), z.literal(3), z.literal(4)])
        .optional()
        .describe(
          'The most columns to use, 2 to 4 (default 2). The grid uses fewer when the space is narrow, down to one.',
        ),
      gap: GAP,
      ...COMMON,
    })
    .strict()
    .describe('Lays out like items in even columns.'),
};

export const CardApi = defineContainer(
  'Card',
  {
    tone: conditional(TONE)
      .optional()
      .describe(
        'Colours the card border: "success", "warning", "error" or "info". Default "neutral", the plain border. Can follow the data with if/then rules.',
      ),
    actionsPlacement: z
      .enum(['footer', 'header'])
      .optional()
      .describe(
        'Where the action buttons go: "footer" (default) after the content, or "header" in the title row, for a card whose actions are always in reach.',
      ),
  },
  'A bordered panel that groups related content under an optional title, with optional action buttons in the footer or the header.',
);

const SECTION = z
  .object({
    title: z.string().describe('The heading of the section, e.g. "Shipping details".'),
    child: C.ComponentId.describe('The id of the component shown for this section, usually a Column.'),
  })
  .strict();

export const TabsApi = {
  name: 'Tabs',
  schema: z
    .object({
      items: childItems(SECTION).describe(
        'The tabs, each {"title", "child"}, as a literal array. Each child id is used once.',
      ),
      ...COMMON,
    })
    .strict()
    .describe('Shows one section at a time, chosen from a row of tab headings.'),
};

export const AccordionApi = {
  name: 'Accordion',
  schema: z
    .object({
      items: childItems(SECTION).describe(
        'The sections, each {"title", "child"}, as a literal array. Each child id is used once.',
      ),
      multiple: z
        .boolean()
        .optional()
        .describe('true lets several sections be open at once; by default opening one closes the others.'),
      ...COMMON,
    })
    .strict()
    .describe('Sections the user expands and collapses, all closed at first.'),
};

export const DividerApi = {
  name: 'Divider',
  schema: z
    .object({
      orientation: ORIENTATION.optional().describe(
        '"horizontal" (default) separates things above and below; "vertical" separates things side by side.',
      ),
      ...COMMON,
    })
    .strict()
    .describe('A thin line between groups of content.'),
};

export const LAYOUT_APIS: ComponentApi[] = [RowApi, ColumnApi, GridApi, CardApi, TabsApi, AccordionApi, DividerApi];

/** What holds for the whole family. It names no component, so excluding one leaves nothing that points at it. */
export const LAYOUT_INTRO =
  'Layout: arrange content with these, and show short content directly rather than tucking it away.';

/** One line per component, dropped with it when it is excluded. A line names no other component. */
export const LAYOUT_GUIDANCE: Record<string, string> = {
  Row: 'lines up a few items side by side; it can also repeat one child per item of a data list.',
  Column: 'stacks items top to bottom; it can also repeat one child per item of a data list.',
  Grid: 'many like items (tiles, cards) in even columns.',
  Card: 'groups related content under a title, with its buttons in actions as its footer, or in its header with actionsPlacement "header"; a tone border is quiet, so also state the reason in text.',
  Tabs: 'sections of which exactly one shows at a time.',
  Accordion: 'secondary detail the user opens on demand.',
  Divider: 'separates groups.',
};
