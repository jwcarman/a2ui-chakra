import type {Collection} from '@jwcarman/a2ui-chakra/catalog';
import {BadgeApi, EmptyStateApi, ProgressApi, StepsApi, TimelineApi} from './apis';

export {BadgeApi, EmptyStateApi, ProgressApi, StepsApi, TimelineApi} from './apis';

const INSTRUCTIONS = `Use the status components to say where things stand, instead of writing it as Text:
- Badge: a short state ("Shipped", "Overdue") inline with other content; prefer it over Text for a state.
- Progress: how far along one task is. One Progress per task; leave value out while the amount is unknown.
- Steps: where the user is in a multi-step process (checkout, onboarding). Timeline: what happened, in order (an order's events).
- EmptyState: use it instead of an empty list or table, to say why nothing is shown and what to do next.`;

/** Badge, Progress, Steps, Timeline and EmptyState, with guidance for the agent. */
export const status: Collection = {
  name: 'status',
  apis: [BadgeApi, ProgressApi, StepsApi, TimelineApi, EmptyStateApi],
  instructions: INSTRUCTIONS,
};
