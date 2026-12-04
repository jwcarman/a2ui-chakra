# @jwcarman/a2ui-chakra

A Chakra UI renderer for A2UI v1.0: the complete basic catalog (Row, Column, List, Card, Divider, Tabs, Modal, Text,
Image, Icon, Video, AudioPlayer, Button, TextField, CheckBox, ChoicePicker, Slider, DateTimeInput), under the stock
basic catalog id, plus the pieces collections build on, and an opt-in `layout` collection with **Grid** (like
items in even columns that fit the container).

```sh
npm install @jwcarman/a2ui-chakra @a2ui/react @a2ui/web_core @chakra-ui/react @emotion/react react-icons zod
```

```tsx
import {MessageProcessor} from '@a2ui/web_core/v1_0';
import {A2uiSurface} from '@a2ui/react';
import {A2uiChakraProvider, createChakraCatalog} from '@jwcarman/a2ui-chakra';

const processor = new MessageProcessor([createChakraCatalog()], onAction);

<A2uiChakraProvider accent="teal"><A2uiSurface surface={surface} /></A2uiChakraProvider>
```

Entry points:

- `@jwcarman/a2ui-chakra`: `A2uiChakraProvider`, `createA2uiSystem`, `createChakraCatalog`, `useA2uiTheme`, `useFormatter`, `LUCIDE_ICONS`, `layoutUi`, `ChakraGrid`.
- `@jwcarman/a2ui-chakra/catalog` (React-free, for agent servers): `defineCatalog`, `BASIC_CATALOG_ID`, the `layout` collection (`GridApi`), and the `Collection` types.
- `@jwcarman/a2ui-chakra/testing`: render helpers for tests (needs `@testing-library/react` and `@a2ui/markdown-it`, both optional peers).

Theming, icons, collections and the full guide: <https://github.com/jwcarman/a2ui-chakra#readme>
