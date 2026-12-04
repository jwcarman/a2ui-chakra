import {z} from 'zod';
import {CommonSchemas as C} from '@a2ui/web_core/v1_0';
import type {ComponentApi} from '../define';
import {COMMON, ORIENTATION, SIZE, defineContainer, listOf} from './rules';

// The layout family: containers that arrange other components. Only Zod schemas live here (no React).

const GAP = SIZE.optional().describe('The space between children: "sm", "md" (default) or "lg".');
const JUSTIFY = z
  .enum(['start', 'center', 'end', 'spaceBetween', 'spaceAround', 'spaceEvenly', 'stretch'])
  .optional()
  .describe('How children are spread along the main axis (default "start"). Use "spaceBetween" to push items to the edges.');
const ALIGN = z.enum(['start', 'center', 'end', 'stretch']).optional().describe('How children line up across the main axis (default "stretch").');

export const RowApi: ComponentApi = {
  name: 'Row',
  schema: z
    .object({
      ...COMMON,
      children: C.ChildList.describe('The children, side by side: ids of components, or a template that makes one child per item of a data list.'),
      gap: GAP,
      align: ALIGN,
      justify: JUSTIFY,
    })
    .strict()
    .describe('Arranges its children in a horizontal row that wraps when it runs out of space.'),
};

export const ColumnApi: ComponentApi = {
  name: 'Column',
  schema: z
    .object({
      ...COMMON,
      children: C.ChildList.describe('The children, stacked top to bottom: ids of components, or a template that makes one child per item of a data list.'),
      gap: GAP,
      align: ALIGN,
      justify: JUSTIFY,
    })
    .strict()
    .describe('Stacks its children vertically.'),
};

export const GridApi: ComponentApi = {
  name: 'Grid',
  schema: z
    .object({
      ...COMMON,
      children: C.ChildList.describe('The items, all of the same kind: tiles, cards, short summaries.'),
      columns: z
        .union([z.literal(2), z.literal(3), z.literal(4)])
        .optional()
        .describe('The most columns to use, 2 to 4 (default 2). The grid uses fewer when the space is narrow, down to one.'),
      gap: GAP,
    })
    .strict()
    .describe('Lays out like items in even columns.'),
};

export const CardApi: ComponentApi = defineContainer('Card', {}, 'A bordered panel that groups related content under an optional title, with optional action buttons at the bottom.');

const SECTION = z
  .object({
    title: z.string().describe('The heading of the section, e.g. "Shipping details".'),
    child: C.ComponentId.describe('The id of the component shown for this section, usually a Column.'),
  })
  .strict();

export const TabsApi: ComponentApi = {
  name: 'Tabs',
  schema: z
    .object({
      ...COMMON,
      items: listOf(SECTION).describe('The tabs, each {"title", "child"}, or a binding like {"@path": "/tabs"} to such an array. Each child id is used once.'),
    })
    .strict()
    .describe('Shows one section at a time, chosen from a row of tab headings.'),
};

export const AccordionApi: ComponentApi = {
  name: 'Accordion',
  schema: z
    .object({
      ...COMMON,
      items: listOf(SECTION).describe('The sections, each {"title", "child"}, or a binding like {"@path": "/sections"} to such an array. Each child id is used once.'),
      multiple: z.boolean().optional().describe('true lets several sections be open at once; by default opening one closes the others.'),
    })
    .strict()
    .describe('Sections the user expands and collapses, all closed at first.'),
};

export const DividerApi: ComponentApi = {
  name: 'Divider',
  schema: z
    .object({
      ...COMMON,
      orientation: ORIENTATION.optional().describe('"horizontal" (default) separates things above and below; "vertical" separates things side by side.'),
    })
    .strict()
    .describe('A thin line between groups of content.'),
};

export const LAYOUT_APIS: ComponentApi[] = [RowApi, ColumnApi, GridApi, CardApi, TabsApi, AccordionApi, DividerApi];

export const LAYOUT_INSTRUCTIONS =
  'Layout: use Column to stack and Row to line up a few items; Row and Column also repeat one child per item of a data list. ' +
  'Use Grid for many like items (tiles, cards) in even columns. Use Card to group related content under a title, with actions as its footer buttons. ' +
  'Use Tabs when exactly one section shows at a time and Accordion for secondary detail the user opens on demand; show short content directly. Divider separates groups.';
