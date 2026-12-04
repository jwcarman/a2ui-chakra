import {z} from 'zod';
import {CommonSchemas as C} from '@a2ui/web_core/v1_0';

// What an agent may put on a screen. Only Zod schemas live here (no React), so an agent server can import this entry
// point. The `.describe()` text is the model's documentation: it ends up in the prompt.

export const AccordionApi = {
  name: 'Accordion',
  schema: z
    .object({
      items: z
        .array(
          z
            .object({
              title: z.string().describe('The section heading the user clicks, e.g. "Shipping details".'),
              child: C.ComponentId.describe('The id of the component shown when the section is open, usually a Column.'),
            })
            .strict(),
        )
        .min(1)
        .max(8)
        .describe(
          'Sections the user expands, 8 or fewer, each child id used once. Use an Accordion for secondary detail several sections deep (help articles, order details); use Tabs when exactly one section is shown at a time, and show the content directly when it is short.',
        ),
      multiple: z.boolean().optional().describe('true lets several sections be open at once; by default opening one closes the others.'),
      defaultOpen: z
        .array(z.number().int().min(0))
        .optional()
        .describe('The positions (0-based) of the sections open at first, e.g. [0]; by default all are closed.'),
    })
    .strict(),
};

export const BreadcrumbApi = {
  name: 'Breadcrumb',
  schema: z
    .object({
      items: z
        .array(
          z
            .object({
              label: z.string().describe('The name of a screen, e.g. "Orders" or "Order 1042".'),
              action: C.Action.optional().describe('Sent when the user clicks this item to go back to that screen. Ignored on the last item.'),
            })
            .strict(),
        )
        .min(1)
        .max(6)
        .describe(
          'Where this screen sits, from the top level down, 6 or fewer: e.g. "Settings" > "Notifications". The last item is the current screen and is never clickable; earlier items with an action are links back.',
        ),
    })
    .strict(),
};

export const PaginationApi = {
  name: 'Pagination',
  schema: z
    .object({
      count: C.DynamicNumber.describe(
        'The total number of items across all pages, e.g. 240 orders. Pagination pages through a long list you serve one page at a time; it is hidden when everything fits on one page.',
      ),
      pageSize: z.number().int().min(1).optional().describe('How many items one page shows; default 10.'),
      page: C.DynamicNumber.describe(
        'The current page, counting from 1. Bind it, e.g. {"@path": "/orders/page"}; the chosen page is written there.',
      ),
      action: C.Action.optional().describe(
        'Sent after the new page is written, so you can send that page: put the page in its context, e.g. {"event": {"name": "loadOrders", "context": {"page": {"@path": "/orders/page"}}}}.',
      ),
    })
    .strict(),
};

export const MenuApi = {
  name: 'Menu',
  schema: z
    .object({
      label: C.DynamicString.describe('The text of the button that opens the menu, e.g. "Actions" or "More".'),
      items: z
        .array(
          z
            .object({
              label: z.string().describe('What the item does, e.g. "Duplicate order".'),
              action: C.Action.describe('Sent when the user chooses this item.'),
              tone: z.enum(['danger']).optional().describe('"danger" colors an item that deletes or cancels something, e.g. "Cancel order".'),
            })
            .strict(),
        )
        .min(1)
        .max(8)
        .describe('The actions, 8 or fewer, in order. Use a Menu for several actions on one thing; use Buttons when there are only one or two.'),
    })
    .strict(),
};

export const DrawerApi = {
  name: 'Drawer',
  schema: z
    .object({
      trigger: C.ComponentId.describe('The id of the component that opens the drawer when clicked, usually a Button.'),
      title: C.DynamicString.describe('The heading at the top of the drawer, e.g. "Order 1042".'),
      child: C.ComponentId.describe(
        'The id of the component shown in the drawer, usually a Column. A Drawer is secondary detail that slides in from the side, like Modal but for longer content (an order history, a help article); use Modal for a short confirmation or form.',
      ),
      placement: z.enum(['start', 'end', 'bottom']).optional().describe('Where the drawer slides in from; default "end" (the right side).'),
    })
    .strict(),
};
