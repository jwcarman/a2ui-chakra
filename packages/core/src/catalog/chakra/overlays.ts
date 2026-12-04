import {z} from 'zod';
import {CommonSchemas as C} from '@a2ui/web_core/v1_0';
import type {ComponentApi} from '../define';
import {defineContainer} from './rules';

// The overlays family: content that opens over the page when a trigger is pressed. Only Zod schemas live here (no React).

const TRIGGER = C.ComponentId.describe('Id of the Button the user presses to open it. The trigger stays on the page; do not also list it elsewhere.');
const TITLE = C.DynamicString.describe('Heading of the overlay, required: it names the overlay for screen readers.');

export const DialogApi = defineContainer(
  'Dialog',
  {trigger: TRIGGER, title: TITLE},
  'A centred window that opens over the page when its trigger is pressed, for a short task or a confirmation. Escape or the close button closes it.',
);

export const DrawerApi = defineContainer(
  'Drawer',
  {
    trigger: TRIGGER,
    title: TITLE,
    placement: z.enum(['start', 'end', 'bottom']).optional().describe('The edge it slides in from: "end" (default), "start" or "bottom".'),
  },
  'A panel that slides in from an edge when its trigger is pressed, for longer detail than a Dialog. Escape or the close button closes it.',
);

export const OVERLAYS_APIS: ComponentApi[] = [DialogApi, DrawerApi];

export const OVERLAYS_INSTRUCTIONS =
  'Overlays: Dialog and Drawer stay closed until their trigger (the id of a Button) is pressed; leave the trigger Button\'s action out, since pressing it opens the overlay by itself, and a placeholder action would also send an event. Use Dialog for a short task or a confirmation and Drawer for longer secondary detail. ' +
  'Give each a title, which is required; put the main content in child and its Buttons in actions; pressing one of those sends its action and then closes the overlay.';
