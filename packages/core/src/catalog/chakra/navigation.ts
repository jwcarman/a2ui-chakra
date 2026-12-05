import {z} from 'zod';
import {CommonSchemas as C} from '@a2ui/web_core/v1_0';
import type {ComponentApi} from '../define';
import {COMMON, listOf, valueSchema} from './rules';

// The navigation family: where the user is and how they move. Only Zod schemas live here (no React).

const CRUMB = z
  .object({
    label: z.string().describe('The name of the page, e.g. "Orders".'),
    action: C.Action.optional().describe(
      'Sent when the item is pressed. Leave it out unless something should be sent, as for an item that is not a link.',
    ),
  })
  .strict();

export const BreadcrumbApi = {
  name: 'Breadcrumb',
  schema: z
    .object({
      items: listOf(CRUMB).describe(
        'The trail from the top down, each {"label", "action"?}, or a binding like {"@path": "/trail"} to such an array. The last item is the current page and is not pressable.',
      ),
      ...COMMON,
    })
    .strict()
    .describe('The trail of pages that leads to the current one.'),
};

export const PaginationApi = {
  name: 'Pagination',
  schema: z
    .object({
      value: C.DynamicNumber.describe(
        'The current page, starting at 1. Bind it to the data model, e.g. {"@path": "/page"}; the page chosen is written there.',
      ),
      total: C.DynamicNumber.describe(
        'How many items there are in all, not how many pages. Nothing shows when there are none.',
      ),
      pageSize: z.number().positive().optional().describe('How many items are on one page; default 10.'),
      action: C.Action.optional().describe(
        'Sent after a page is chosen, once the new page is written. Leave it out unless something should be sent; a paged list needs it to load the new page.',
      ),
      ...COMMON,
    })
    .strict()
    .describe('Page-by-page navigation through a long list that is served one page at a time.'),
  // The page chosen is written to value, so the user edits it.
  metadata: valueSchema({
    value: {type: 'integer', mode: 'readWrite', constraints: {minimum: 1}},
    total: {type: 'integer', constraints: {minimum: 0}},
  }),
};

export const NAVIGATION_APIS: ComponentApi[] = [BreadcrumbApi, PaginationApi];

/** What holds for the whole family. It names no component, so excluding one leaves nothing that points at it. */
export const NAVIGATION_INTRO = 'Navigation: show where the user is and move through long content.';

/** One line per component, dropped with it when it is excluded. A line names no other component. */
export const NAVIGATION_GUIDANCE: Record<string, string> = {
  Breadcrumb: 'where this screen sits, with the last item as the current page.',
  Pagination:
    'pages through a long list served one page at a time: bind its value to a page number, give total as the count of items, and refill the list when its action arrives.',
};
