# @jwcarman/a2ui-chakra-charts

Chart components for A2UI v1.0, rendered with Chakra UI Charts: **BarChart**, **DonutChart**, **LineChart**,
**AreaChart**, **BarList**, **BarSegment**, **ScatterChart**, **RadarChart** and **Sparkline**. An extension of the
Chakra catalog in `@jwcarman/a2ui-chakra`. Every chart names the fields it reads (`x`, plus `y` or `series`) and has
the same Chart/Table toggle, whose table uses the chart's own fields and `format`.

```sh
npm install @jwcarman/a2ui-chakra-charts @jwcarman/a2ui-chakra @chakra-ui/charts recharts
```

```ts
// catalog.ts (shared with the agent server)
import {defineChakraCatalog} from '@jwcarman/a2ui-chakra/catalog';
import {charts} from '@jwcarman/a2ui-chakra-charts/catalog';
export const myCatalog = defineChakraCatalog({id: 'https://myapp.example/catalog/v1', extensions: [charts]});

// browser
import {createChakraCatalog} from '@jwcarman/a2ui-chakra';
import {chartsUi} from '@jwcarman/a2ui-chakra-charts';
const catalog = createChakraCatalog(myCatalog, [chartsUi]);
```

- `@jwcarman/a2ui-chakra-charts`: `chartsUi`, the `Chakra*` chart implementations and `ChartFrame`.
- `@jwcarman/a2ui-chakra-charts/catalog` (React-free): the `charts` extension with the zod APIs, model instructions and a validator for the fields each chart names.

Series colors come from the provider's `chartColors`; keep that a stable reference. Full guide:
<https://github.com/jwcarman/a2ui-chakra#readme>
