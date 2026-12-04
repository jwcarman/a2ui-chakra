# @jwcarman/a2ui-chakra-status

Status components for A2UI v1.0, rendered with Chakra UI: **Badge**, **Progress**, **Steps**, **Timeline**, **EmptyState** and **Alert**.

```sh
npm install @jwcarman/a2ui-chakra-status @jwcarman/a2ui-chakra
```

```ts
// catalog.ts (shared with the agent server)
import {defineCatalog} from '@jwcarman/a2ui-chakra/catalog';
import {status} from '@jwcarman/a2ui-chakra-status/catalog';
export const myCatalog = defineCatalog({id: 'https://myapp.example/catalog/v1', collections: [status]});

// browser
import {createChakraCatalog} from '@jwcarman/a2ui-chakra';
import {statusUi} from '@jwcarman/a2ui-chakra-status';
const catalog = createChakraCatalog(myCatalog, [statusUi]);
```

- `@jwcarman/a2ui-chakra-status`: `statusUi` and the `ChakraBadge`, `ChakraProgress`, `ChakraSteps`, `ChakraTimeline`, `ChakraEmptyState`, `ChakraAlert` implementations.
- `@jwcarman/a2ui-chakra-status/catalog` (React-free): the `status` collection with the zod APIs and model instructions.

Full guide: <https://github.com/jwcarman/a2ui-chakra#readme>
