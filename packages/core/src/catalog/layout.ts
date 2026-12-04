import {z} from 'zod';
import {CommonSchemas as C} from '@a2ui/web_core/v1_0';
import type {Collection} from './define';

// Layout beyond the basic catalog's Row and Column. Opt-in like any collection: add `layout` to defineCatalog and
// `layoutUi` to createChakraCatalog. Only Zod schemas live here (no React), so an agent server can import it.

export const GridApi = {
  name: 'Grid',
  schema: z
    .object({
      children: C.ChildList.describe('The items, all of the same kind: stat tiles, cards, short summaries.'),
      columns: z
        .union([z.literal(2), z.literal(3), z.literal(4)])
        .optional()
        .describe('The most columns to use, 2 to 4 (default 2). The grid uses fewer when the space is narrow, down to one.'),
    })
    .strict(),
};

const INSTRUCTIONS = `Grid lays out like items in even columns: a set of stat tiles, cards or short summaries. Use Row for a few items of different widths, and Column for a stack.`;

/** Grid, with guidance for the agent. */
export const layout: Collection = {
  name: 'layout',
  apis: [GridApi],
  instructions: INSTRUCTIONS,
};
