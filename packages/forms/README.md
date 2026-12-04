# @jwcarman/a2ui-chakra-forms

Form inputs for A2UI v1.0, rendered with Chakra UI: **Switch**, **Select**, **NumberInput**, **PinInput**, **SegmentedControl**, **RatingGroup**, **TagsInput** and **Fieldset**.

```sh
npm install @jwcarman/a2ui-chakra-forms @jwcarman/a2ui-chakra
```

```ts
// catalog.ts (shared with the agent server)
import {defineCatalog} from '@jwcarman/a2ui-chakra/catalog';
import {forms} from '@jwcarman/a2ui-chakra-forms/catalog';
export const myCatalog = defineCatalog({id: 'https://myapp.example/catalog/v1', collections: [forms]});

// browser
import {createChakraCatalog} from '@jwcarman/a2ui-chakra';
import {formsUi} from '@jwcarman/a2ui-chakra-forms';
const catalog = createChakraCatalog(myCatalog, [formsUi]);
```

- `@jwcarman/a2ui-chakra-forms`: `formsUi` and the `ChakraSwitch`, `ChakraSelect`, `ChakraNumberInput`, `ChakraPinInput`, `ChakraSegmentedControl`, `ChakraRatingGroup`, `ChakraTagsInput`, `ChakraFieldset` implementations.
- `@jwcarman/a2ui-chakra-forms/catalog` (React-free): the `forms` collection with the zod APIs and model instructions.

Every input binds its `value` to the data model and writes back as the user changes it, and takes `checks` and `accessibility` exactly as the basic inputs do (a failing check marks the field invalid and shows its message). NumberInput writes numbers, never text; RatingGroup writes the number of stars; TagsInput writes an array of strings; PinInput writes the characters typed so far as one string. An emptied NumberInput writes `null`. Switch and SegmentedControl take an optional `action`, sent right after the new value is written, for a change the agent should hear about at once; SegmentedControl's `hideLabel` hides its label on screen but keeps it for screen readers.

Full guide: <https://github.com/jwcarman/a2ui-chakra#readme>
