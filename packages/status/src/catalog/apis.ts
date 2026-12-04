import {z} from 'zod';
import {CommonSchemas as C} from '@a2ui/web_core/v1_0';
import {IconApi} from '@a2ui/web_core/catalogs/basic/v1';

// What an agent may put on a screen. Only Zod schemas live here (no React), so an agent server can import this entry
// point. The `.describe()` text is the model's documentation: it ends up in the prompt.

const TONE = z.enum(['neutral', 'info', 'good', 'warning', 'bad']);

// The same icon names as the basic catalog's Icon (the enum half of its `name`).
const ICON_NAME = IconApi.schema.shape.name.options[0];

export const BadgeApi = {
  name: 'Badge',
  schema: z
    .object({
      text: C.DynamicString.describe('A short inline label, 20 characters max: a state such as "Shipped", "Overdue" or "Paid". Never a sentence.'),
      tone: TONE.optional().describe('Colors the badge: "good" for a done or healthy state, "warning" for one needing attention, "bad" for a failed or late one, "info" for a notice, else omit.'),
    })
    .strict(),
};

export const ProgressApi = {
  name: 'Progress',
  schema: z
    .object({
      label: C.DynamicString.optional().describe('What is progressing, e.g. "Uploading order history".'),
      value: C.DynamicNumber.optional().describe(
        'How far along it is, from 0 to max. May be bound with {"@path": "/some/path"} to a data-model number. Leave it out while the amount is unknown and the bar shows an indeterminate "working" state.',
      ),
      max: z.number().optional().describe('The value that means done. Defaults to 100.'),
      tone: TONE.optional().describe('Colors the bar: "good" when on track, "warning" when at risk, "bad" when failing, else omit.'),
      shape: z.enum(['bar', 'circle']).optional().describe('"bar" (default) for a row of a form or list; "circle" for a compact dial.'),
      showValue: z.boolean().optional().describe('Show the percentage of max next to the bar. Defaults to false.'),
    })
    .strict(),
};

export const StepsApi = {
  name: 'Steps',
  schema: z
    .object({
      steps: z
        .array(
          z
            .object({
              title: z.string().describe('The step name, a few words, e.g. "Payment".'),
              description: z.string().optional().describe('One short line under the title.'),
            })
            .strict(),
        )
        .describe('The stages of a multi-step process, in order. 7 steps or fewer.'),
      current: C.DynamicNumber.describe(
        'Zero-based index of the step the user is on. Earlier steps show as complete; a number equal to the step count means all are complete. This is a read-only display: it has no buttons.',
      ),
    })
    .strict(),
};

export const TimelineApi = {
  name: 'Timeline',
  schema: z
    .object({
      items: z
        .array(
          z
            .object({
              title: z.string().describe('What happened, a few words, e.g. "Order shipped".'),
              time: z.string().optional().describe('When, already formatted, e.g. "Mar 7, 9:30 AM".'),
              text: z.string().optional().describe('One short supporting sentence.'),
              tone: TONE.optional().describe('Colors the marker: "good" for a success, "bad" for a failure, else omit.'),
            })
            .strict(),
        )
        .describe('Events in the order they should read, usually oldest first. 12 items or fewer.'),
    })
    .strict(),
};

export const EmptyStateApi = {
  name: 'EmptyState',
  schema: z
    .object({
      title: C.DynamicString.describe('What is missing, one short sentence, e.g. "No orders yet".'),
      text: C.DynamicString.optional().describe('Why it is empty and what to do next, one or two sentences.'),
      icon: ICON_NAME.optional().describe('A catalog icon name shown above the title, e.g. "folder" or "search".'),
    })
    .strict(),
};

export const AlertApi = {
  name: 'Alert',
  schema: z
    .object({
      title: C.DynamicString.describe(
        'A message about this screen or something the user just did, one short sentence: "Your changes were saved.", "This cannot be undone." Not for the state of one item; use Badge for that.',
      ),
      text: C.DynamicString.optional().describe('One or two supporting sentences: what happens next, or what to do about it.'),
      tone: z
        .enum(['info', 'good', 'warning', 'bad'])
        .optional()
        .describe('"good" when something succeeded, "warning" before a risky or irreversible step, "bad" when something failed, else "info" (the default).'),
    })
    .strict(),
};
