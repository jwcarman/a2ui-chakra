import type {Collection} from '@jwcarman/a2ui-chakra/catalog';
import {DataTableApi, InsightApi, StatApi} from './apis';
import {validate} from './validate';

export {DataTableApi, InsightApi, StatApi} from './apis';

const INSTRUCTIONS = `Prefer the data components over Text. Choose by the question:
- Stat: a headline number. Add change and trend when a comparison is the point ("+12% vs 2024").
- Insight: ONE callout for the single most important finding or caution, such as a partial-year warning. At most two per screen, directly under the heading; never repeat what the heading says.
- DataTable: detail rows, or when exact figures matter more than shape.`;

/** Stat, Insight and DataTable, with guidance for the agent and a check that table rows exist and carry their columns. */
export const data: Collection = {
  name: 'data',
  apis: [StatApi, InsightApi, DataTableApi],
  instructions: INSTRUCTIONS,
  validate,
};
