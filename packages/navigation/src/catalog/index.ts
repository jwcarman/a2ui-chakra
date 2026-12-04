import type {Collection} from '@jwcarman/a2ui-chakra/catalog';
import {AccordionApi, BreadcrumbApi, DrawerApi, MenuApi, PaginationApi} from './apis';

export {AccordionApi, BreadcrumbApi, DrawerApi, MenuApi, PaginationApi} from './apis';

const INSTRUCTIONS = `Prefer showing content over hiding it; Accordion and Drawer are for secondary detail only.
- Accordion: sections the user expands (order details, help articles), 8 or fewer. Use Tabs when exactly one section is shown at a time.
- Breadcrumb: where this screen sits (Settings > Notifications). The last item is the current screen; give earlier items an action to go back.
- Pagination: pages through a long list you serve one page at a time. Bind page with {"@path": ...}; its action is sent after the new page is written, so put that path in the action's context.
- Menu: several actions on one thing behind one button (Edit, Duplicate, Cancel order). Use Buttons when there are only one or two; give destructive items tone "danger".
- Drawer: longer secondary detail that slides in from the side when its trigger is clicked. Use Modal for a short confirmation or form.`;

/** Accordion, Breadcrumb, Pagination, Menu and Drawer, with guidance for the agent. */
export const navigation: Collection = {
  name: 'navigation',
  apis: [AccordionApi, BreadcrumbApi, PaginationApi, MenuApi, DrawerApi],
  instructions: INSTRUCTIONS,
};
