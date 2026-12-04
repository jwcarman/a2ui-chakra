import {z} from 'zod';
import {CommonSchemas as C} from '@a2ui/web_core/v1_0';

// What an agent may put on a screen. Only Zod schemas live here (no React), so an agent server can import this entry
// point. The `.describe()` text is the model's documentation: it ends up in the prompt.

const FORMAT = z.enum(['int', 'currency', 'pct', 'decimal1']);
const SERIES = (max: number) =>
  z
    .array(z.object({key: z.string(), label: z.string()}).strict())
    .max(max)
    .describe(`The measures to draw (at most ${max}): the row key and a legend label for each.`);

export const ChartApi = {
  name: 'Chart',
  schema: z
    .object({
      kind: z.enum(['bar', 'donut']).describe('"bar" to compare categories (ranked), "donut" for share of a whole (6 slices or fewer).'),
      title: C.DynamicString.optional().describe('Title shown above the chart.'),
      data: C.DynamicValue.describe('A binding like {"@path": "/byCategory"} to an array of {label, value} (numbers) in the data model. 12 bars or fewer.'),
      unit: z.string().optional().describe('Prefix shown before values, e.g. "$". Use "" for counts; for a percentage, multiply by 100 and set suffix "%".'),
      suffix: z.string().optional().describe('Text after values, e.g. "%".'),
    })
    .strict(),
};

export const LineChartApi = {
  name: 'LineChart',
  schema: z
    .object({
      title: C.DynamicString.optional().describe('Title shown above the chart.'),
      data: C.DynamicValue.describe(
        'A binding like {"@path": "/trend"} to an array of row objects in time order, e.g. [{month: "2026-01", returns: 0.08, spend: 9100}, ...]. One row per x value.',
      ),
      x: z.string().describe('Key of the x-axis field in each row, e.g. "month".'),
      series: z
        .array(z.object({key: z.string(), label: z.string()}).strict())
        .describe('One or two lines to draw: the row key and a legend label for each.'),
      normalize: z
        .boolean()
        .optional()
        .describe('true to index every line to 100 at the first point, so two metrics with different units can be compared by trend. Use it when plotting two different units together.'),
      format: FORMAT.optional().describe('How y values are shown. "pct" expects fractions (0.08 = 8%). Ignored when normalize is true.'),
    })
    .strict(),
};

export const AreaChartApi = {
  name: 'AreaChart',
  schema: z
    .object({
      title: C.DynamicString.optional().describe('Title shown above the chart.'),
      data: C.DynamicValue.describe('A binding like {"@path": "/trend"} to an array of row objects in time order, one row per x value.'),
      x: z.string().describe('Key of the x-axis field in each row, e.g. "month".'),
      series: SERIES(3),
      stacked: z
        .boolean()
        .optional()
        .describe('true to stack the series so the top edge is their total: use for how a total is made up over time. Omit for one series, or series that should be compared separately.'),
      format: FORMAT.optional().describe('How y values are shown. "pct" expects fractions (0.08 = 8%).'),
    })
    .strict(),
};

export const SparklineApi = {
  name: 'Sparkline',
  schema: z
    .object({
      data: C.DynamicValue.describe('A binding like {"@path": "/spark"} to an array of row objects in time order.'),
      y: z.string().optional().describe('Key of the numeric field in each row. Default "value".'),
      tone: z.enum(['neutral', 'good', 'bad']).optional().describe('Line color: "good" when the trend is favourable, "bad" when not, else omit.'),
    })
    .strict(),
};

export const BarListApi = {
  name: 'BarList',
  schema: z
    .object({
      title: C.DynamicString.optional().describe('Title shown above the list.'),
      data: C.DynamicValue.describe(
        'A binding like {"@path": "/top"} to an array of {label, value} (numbers) in the data model. Up to 15 items; they are shown sorted by value, largest first.',
      ),
      unit: z.string().optional().describe('Prefix shown before values, e.g. "$". Use "" for counts.'),
      suffix: z.string().optional().describe('Text after values, e.g. "%".'),
    })
    .strict(),
};

export const BarSegmentApi = {
  name: 'BarSegment',
  schema: z
    .object({
      title: C.DynamicString.optional().describe('Title shown above the bar.'),
      data: C.DynamicValue.describe('A binding like {"@path": "/mix"} to an array of {label, value} (numbers, not negative) in the data model: the parts of one whole. 2 to 6 parts.'),
      unit: z.string().optional().describe('Prefix shown before values, e.g. "$". Use "" for counts.'),
      suffix: z.string().optional().describe('Text after values, e.g. "%".'),
    })
    .strict(),
};

export const ScatterChartApi = {
  name: 'ScatterChart',
  schema: z
    .object({
      title: C.DynamicString.optional().describe('Title shown above the chart.'),
      data: C.DynamicValue.describe('A binding like {"@path": "/points"} to an array of row objects, one per point, in the data model.'),
      x: z.string().describe('Key of the numeric field on the horizontal axis.'),
      y: z.string().describe('Key of the numeric field on the vertical axis.'),
      pointLabel: z.string().optional().describe('Key of a text field that names each point (shown on hover), e.g. "category".'),
      xLabel: z.string().optional().describe('Horizontal axis title, e.g. "Ad spend".'),
      yLabel: z.string().optional().describe('Vertical axis title, e.g. "Return rate".'),
      xFormat: FORMAT.optional().describe('How x values are shown. "pct" expects fractions (0.08 = 8%).'),
      yFormat: FORMAT.optional().describe('How y values are shown. "pct" expects fractions (0.08 = 8%).'),
    })
    .strict(),
};

export const RadarChartApi = {
  name: 'RadarChart',
  schema: z
    .object({
      title: C.DynamicString.optional().describe('Title shown above the chart.'),
      data: C.DynamicValue.describe('A binding like {"@path": "/profile"} to an array of row objects, one per spoke, in the data model. All measures must be on the same scale.'),
      axis: z.string().describe('Key of the text field that names each spoke, e.g. "metric".'),
      series: SERIES(3),
    })
    .strict(),
};
