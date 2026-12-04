# @jwcarman/a2ui-chakra-navigation

Navigation for A2UI v1.0, rendered with Chakra UI: **Accordion**, **Breadcrumb**, **Pagination**, **Menu** and **Drawer**.

```sh
npm install @jwcarman/a2ui-chakra-navigation @jwcarman/a2ui-chakra
```

```ts
// catalog.ts (shared with the agent server)
import {defineCatalog} from '@jwcarman/a2ui-chakra/catalog';
import {navigation} from '@jwcarman/a2ui-chakra-navigation/catalog';
export const myCatalog = defineCatalog({id: 'https://myapp.example/catalog/v1', collections: [navigation]});

// browser
import {createChakraCatalog} from '@jwcarman/a2ui-chakra';
import {navigationUi} from '@jwcarman/a2ui-chakra-navigation';
const catalog = createChakraCatalog(myCatalog, [navigationUi]);
```

- `@jwcarman/a2ui-chakra-navigation`: `navigationUi` and the `ChakraAccordion`, `ChakraBreadcrumb`, `ChakraPagination`, `ChakraMenu`, `ChakraDrawer` implementations.
- `@jwcarman/a2ui-chakra-navigation/catalog` (React-free): the `navigation` collection with the zod APIs and model instructions.

Accordion sections and the Drawer render other components by id, like the basic Tabs and Modal. Breadcrumb and Menu items each carry their own action. Pagination writes the chosen page (1-based) to its bound `page` and only then sends its action, so an action context that reads the page path carries the new page; it is hidden when everything fits on one page.

Full guide: <https://github.com/jwcarman/a2ui-chakra#readme>
