# @jwcarman/a2ui-chakra-data

Data components for A2UI v1.0, rendered with Chakra UI: **Stat**, **Insight** and **DataTable**. No chart dependency.

```sh
npm install @jwcarman/a2ui-chakra-data @jwcarman/a2ui-chakra
```

```ts
// catalog.ts (shared with the agent server)
import {defineCatalog} from '@jwcarman/a2ui-chakra/catalog';
import {data} from '@jwcarman/a2ui-chakra-data/catalog';
export const myCatalog = defineCatalog({id: 'https://myapp.example/catalog/v1', collections: [data]});

// browser
import {createChakraCatalog} from '@jwcarman/a2ui-chakra';
import {dataUi} from '@jwcarman/a2ui-chakra-data';
const catalog = createChakraCatalog(myCatalog, [dataUi]);
```

- `@jwcarman/a2ui-chakra-data`: `dataUi` and the `ChakraStat`, `ChakraInsight`, `ChakraDataTable` implementations.
- `@jwcarman/a2ui-chakra-data/catalog` (React-free): the `data` collection with the zod APIs, model instructions and row validator.

Full guide: <https://github.com/jwcarman/a2ui-chakra#readme>
