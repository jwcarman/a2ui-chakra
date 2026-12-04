# @jwcarman/a2ui-chakra-content

Content components for A2UI v1.0, rendered with Chakra UI: **Avatar**, **Blockquote**, **CodeBlock**, **Link**, **DataList** and **QrCode**.

```sh
npm install @jwcarman/a2ui-chakra-content @jwcarman/a2ui-chakra
```

```ts
// catalog.ts (shared with the agent server)
import {defineCatalog} from '@jwcarman/a2ui-chakra/catalog';
import {content} from '@jwcarman/a2ui-chakra-content/catalog';
export const myCatalog = defineCatalog({id: 'https://myapp.example/catalog/v1', collections: [content]});

// browser
import {createChakraCatalog} from '@jwcarman/a2ui-chakra';
import {contentUi} from '@jwcarman/a2ui-chakra-content';
const catalog = createChakraCatalog(myCatalog, [contentUi]);
```

- `@jwcarman/a2ui-chakra-content`: `contentUi` and the `ChakraAvatar`, `ChakraBlockquote`, `ChakraCodeBlock`, `ChakraLink`, `ChakraDataList`, `ChakraQrCode` implementations.
- `@jwcarman/a2ui-chakra-content/catalog` (React-free): the `content` collection with the zod APIs, model instructions, and a check that a bound DataList path holds an array of `{label, value}`.

Link only renders `http:`, `https:` and `mailto:` URLs as links; anything else is plain text.

Full guide: <https://github.com/jwcarman/a2ui-chakra#readme>
