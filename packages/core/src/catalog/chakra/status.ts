import {z} from 'zod';
import {CommonSchemas as C} from '@a2ui/web_core/v1_0';
import type {ComponentApi} from '../define';
import {iconNames} from './text';
import {COMMON, TONE, conditional, listOf} from './rules';

// The status family: where things stand. Only Zod schemas live here (no React).

export const BadgeApi = {
  name: 'Badge',
  schema: z
    .object({
      text: C.DynamicString.describe(
        'A short inline label, 20 characters max: a state such as "Shipped", "Overdue" or "Paid". Never a sentence.',
      ),
      tone: conditional(TONE)
        .optional()
        .describe(
          '"success" for a done or healthy state, "warning" for one needing attention, "error" for a failed or late one, "info" for a notice. Default "neutral".',
        ),
      icon: iconNames.optional().describe('An icon name from the shared list, shown before the text.'),
      ...COMMON,
    })
    .strict()
    .describe('A short state label shown inline with other content.'),
};

export const AlertApi = {
  name: 'Alert',
  schema: z
    .object({
      title: C.DynamicString.describe(
        'A message about this screen or something the user just did, one short sentence: "Your changes were saved.", "This cannot be undone." Not for the state of one item.',
      ),
      description: C.DynamicString.optional().describe(
        'One or two supporting sentences: what happens next, or what to do about it.',
      ),
      tone: conditional(TONE)
        .optional()
        .describe(
          '"success" when something succeeded, "warning" before a risky or irreversible step, "error" when something failed, else "info". Default "info".',
        ),
      ...COMMON,
    })
    .strict()
    .describe("A message about the screen or the user's last action."),
};

export const ProgressApi = {
  name: 'Progress',
  schema: z
    .object({
      label: C.DynamicString.optional().describe('What is progressing, e.g. "Uploading photos".'),
      value: C.DynamicNumber.optional().describe(
        'How far along it is, from 0 to max. Bind it to the data model, e.g. {"@path": "/done"}. Leave it out while the amount is unknown and it shows an indeterminate "working" state.',
      ),
      max: z.number().optional().describe('The value that means done. Default 100.'),
      tone: conditional(TONE)
        .optional()
        .describe('"success" when on track, "warning" when at risk, "error" when failing. Default "neutral".'),
      variant: z
        .enum(['bar', 'circle'])
        .optional()
        .describe('"bar" (default) for a row of a form or list; "circle" for a compact dial.'),
      showValue: z
        .boolean()
        .optional()
        .describe('Show the percentage of max next to the bar, or inside the circle. Default false.'),
      ...COMMON,
    })
    .strict()
    .describe('How far along one task is.'),
};

const STEP = z
  .object({
    title: z.string().describe('The step name, a few words, e.g. "Payment".'),
    description: z.string().optional().describe('One short line under the title.'),
  })
  .strict();

export const StepsApi = {
  name: 'Steps',
  schema: z
    .object({
      items: listOf(STEP).describe(
        'The stages of a multi-step process, in order, 7 or fewer, each {"title", "description"?}, or a binding like {"@path": "/stages"} to such an array.',
      ),
      value: C.DynamicNumber.describe(
        'Zero-based index of the step the user is on. Earlier steps show as complete; a number equal to the step count means all are complete. Bind it to the data model, e.g. {"@path": "/step"}. Read-only: it has no buttons.',
      ),
      ...COMMON,
    })
    .strict()
    .describe('Where the user is in a multi-step process, such as checkout.'),
};

const EVENT = z
  .object({
    title: z.string().describe('What happened, a few words, e.g. "Order shipped".'),
    description: z.string().optional().describe('One short supporting sentence.'),
    time: z.string().optional().describe('When, already formatted, e.g. "Mar 7, 9:30 AM".'),
    tone: TONE.optional().describe(
      'Colours the marker: "success" for a success, "error" for a failure. Default "neutral". A single tone word.',
    ),
  })
  .strict();

export const TimelineApi = {
  name: 'Timeline',
  schema: z
    .object({
      items: listOf(EVENT).describe(
        'Events in the order they should read, usually oldest first, 12 or fewer, each {"title", "description"?, "time"?, "tone"?}, or a binding like {"@path": "/events"} to such an array.',
      ),
      ...COMMON,
    })
    .strict()
    .describe('What happened, in order, such as the events of an order.'),
};

// EmptyState has the container's title, description and actions, but no child: it is the content.
export const EmptyStateApi = {
  name: 'EmptyState',
  schema: z
    .object({
      title: C.DynamicString.describe('What is missing, one short sentence, e.g. "No orders yet".'),
      description: C.DynamicString.optional().describe('Why it is empty and what to do next, one or two sentences.'),
      icon: iconNames
        .optional()
        .describe('An icon name from the shared list, shown above the title, e.g. "folder" or "search".'),
      actions: C.ChildList.optional().describe(
        'Ids of Buttons shown under the text, e.g. one that creates the first item.',
      ),
      ...COMMON,
    })
    .strict()
    .describe('Says why nothing is shown and what to do next. Use it in place of an empty list or table.'),
};

export const STATUS_APIS: ComponentApi[] = [BadgeApi, AlertApi, ProgressApi, StepsApi, TimelineApi, EmptyStateApi];

/** What holds for the whole family. It names no component, so excluding one leaves nothing that points at it. */
export const STATUS_INTRO = 'Status: say where things stand with these instead of writing it as prose.';

/** One line per component, dropped with it when it is excluded. A line names no other component. */
export const STATUS_GUIDANCE: Record<string, string> = {
  Badge: 'a short state ("Shipped", "Overdue") inline with other content.',
  Alert:
    "a message about the screen or the user's last action (saved, failed, cannot be undone), one per message, placed above the content it is about.",
  Progress: 'how far along one task is: one per task, with value left out while the amount is unknown.',
  Steps: 'where the user is in a multi-step process.',
  Timeline: 'what happened, in order.',
  EmptyState:
    'replaces an empty list or table, saying why nothing is shown, with buttons in actions for what to do next.',
};
