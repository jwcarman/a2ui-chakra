# @jwcarman/a2ui-chakra-charts

Chart components for A2UI v1.0, rendered with Chakra UI Charts: **Chart** (bar, donut), **LineChart**, **AreaChart**,
**Sparkline**, **BarList**, **BarSegment**, **ScatterChart** and **RadarChart**. Charts offer a client-side view
switcher (for example bars, donut, table).

```sh
npm install @jwcarman/a2ui-chakra-charts @jwcarman/a2ui-chakra @chakra-ui/charts recharts
```

```ts
// catalog.ts (shared with the agent server)
import {defineCatalog} from '@jwcarman/a2ui-chakra/catalog';
import {charts} from '@jwcarman/a2ui-chakra-charts/catalog';
export const myCatalog = defineCatalog({id: 'https://myapp.example/catalog/v1', collections: [charts]});

// browser
import {createChakraCatalog} from '@jwcarman/a2ui-chakra';
import {chartsUi} from '@jwcarman/a2ui-chakra-charts';
const catalog = createChakraCatalog(myCatalog, [chartsUi]);
```

- `@jwcarman/a2ui-chakra-charts`: `chartsUi` and the `Chakra*` chart implementations.
- `@jwcarman/a2ui-chakra-charts/catalog` (React-free): the `charts` collection with the zod APIs, model instructions and row validator.

Series colors come from the provider's `chartColors`; keep that a stable reference. Full guide:
<https://github.com/jwcarman/a2ui-chakra#readme>
