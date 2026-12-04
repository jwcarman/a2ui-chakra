import type {Collection} from './define';
import {GridApi as ChakraGridApi} from './chakra/layout';

// Until the old collections are retired, Grid is also offered as a stand-alone collection for `defineCatalog`. It is the
// layout family's Grid, so the two can never drift apart.

export const GridApi = ChakraGridApi;

const INSTRUCTIONS = `Grid lays out like items in even columns: a set of stat tiles, cards or short summaries. Use Row for a few items of different widths, and Column for a stack.`;

/** Grid, with guidance for the agent. */
export const layout: Collection = {
  name: 'layout',
  apis: [GridApi],
  instructions: INSTRUCTIONS,
};
