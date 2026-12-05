import {z} from 'zod';
import {CommonSchemas as C} from '@a2ui/web_core/v1_0';
import type {ComponentApi} from '../define';
import {defineContainer} from './rules';

// The overlays family: content that opens over the page when a trigger is pressed. Only Zod schemas live here (no React).

const TRIGGER = C.ComponentId.describe(
  'Id of the Button the user presses to open it. The trigger stays on the page; do not also list it elsewhere.',
);
const TITLE = C.DynamicString.describe("The overlay's heading, required: it names the overlay for screen readers.");
const OPEN = C.DynamicBoolean.optional().describe(
  'Bind it to a path, e.g. {"@path": "/ui/invite/open"}, to open and close the overlay from the data model; opening and closing it writes the path. While bound, pressing one of its actions does not close it: write false when it should close. Use a path, not a function, which cannot be written. Leave it out to open it only from its trigger.',
);

export const DialogApi = defineContainer(
  'Dialog',
  {trigger: TRIGGER, title: TITLE, open: OPEN},
  'A centred window that opens over the page when its trigger is pressed, for a short task or a confirmation. Escape or the close button closes it.',
);

export const DrawerApi = defineContainer(
  'Drawer',
  {
    trigger: TRIGGER,
    title: TITLE,
    placement: z
      .enum(['start', 'end', 'bottom'])
      .optional()
      .describe('The edge it slides in from: "end" (default), "start" or "bottom".'),
    open: OPEN,
  },
  'A panel that slides in from an edge when its trigger is pressed, for longer detail than a centred window holds. Escape or the close button closes it.',
);

export const OVERLAYS_APIS: ComponentApi[] = [DialogApi, DrawerApi];

/** What holds for the whole family. It names no component, so excluding one leaves nothing that points at it. */
export const OVERLAYS_INTRO =
  "Overlays: each stays closed until its trigger (the id of a button) is pressed; leave the trigger button's action out, since pressing it opens the overlay by itself, and a placeholder action would also send an event. Give each a title, which is required; put the main content in child and its buttons in actions; pressing one of those sends its action and then closes the overlay. To open or close one yourself, bind its open to a path and write true or false there; while open is bound, its actions no longer close it, so write false once the work is done.";

/** One line per component, dropped with it when it is excluded. A line names no other component. */
export const OVERLAYS_GUIDANCE: Record<string, string> = {
  Dialog: 'a centred window, for a short task or a confirmation.',
  Drawer: 'a panel from an edge, for longer secondary detail.',
};
