import {z} from 'zod';
import {CommonSchemas as C} from '@a2ui/web_core/v1_0';
import {
  CHART_FORMAT,
  COMMON,
  CURRENCY_OR_MONEY,
  MONEY_SCHEMA,
  ORIENTATION,
  TONE,
  conditional,
  listOf,
  valueSchema,
} from '@jwcarman/a2ui-chakra/catalog';

// What an agent may put on a screen. Only Zod schemas live here (no React), so an agent server can import this entry
// point. The `.describe()` text is the model's documentation: it ends up in the prompt. Every chart names the fields of
// its rows (`x`, plus `y` or `series`), so no chart needs rows with fixed field names.

const TITLE = C.DynamicString.optional().describe('Title shown above the chart.');
const DESCRIPTION = C.DynamicString.optional().describe(
  'Supporting text under the title, e.g. what the figures cover.',
);
const EMPTY_TEXT = z
  .string()
  .optional()
  .describe('Shown in place of the chart when it has no rows, e.g. "No deals closed yet". Defaults to "No data yet".');
const DATA = (example: string) =>
  listOf(z.record(z.string(), z.unknown())).describe(
    `The rows, one per category or point: an array of objects, or a binding like {"@path": "${example}"} to such an array in the data model.`,
  );
// What each chart's rows hold (a2ui-surface-schema's com_jwcarman_valueSchema extension): the fields its props name, numbers where it draws
// them, or money objects under a money format. A category may be a name or a number (a year).
const CATEGORY = {type: ['string', 'number']};
const ROWS = (fields: Record<string, unknown>[]) => valueSchema({data: {container: 'array', fields}});
const X_CATEGORY = {name: '/x', type: CATEGORY};
const VALUE = (name: string, format: string) => ({
  name,
  select: format,
  cases: {money: MONEY_SCHEMA},
  default: {type: 'number'},
});
const Y_NUMBER = VALUE('/y', '/format');
const SERIES_NUMBERS = VALUE('/series/*/key', '/format');

const FORMAT_OF = (what: string) =>
  CHART_FORMAT.optional().describe(
    `How ${what} are shown. "percent" reads fractions: 0.25 is shown as 25%. ${CURRENCY_OR_MONEY} Under money every value of the chart is money in one currency.`,
  );
const X = (what: string) => z.string().describe(what);
const Y = (what: string) => z.string().describe(what);
const SERIES = (max: number) =>
  z
    .array(
      z
        .object({
          key: z.string().describe('The field of each row that holds this number.'),
          label: z.string().describe('Legend and column name for this series.'),
          tone: TONE.optional().describe(
            'Colours the series by what it means, e.g. "success" for won and "error" for lost. Leave it out to take the next chart colour.',
          ),
        })
        .strict(),
    )
    .max(max)
    .describe(`The number fields to draw (at most ${max}): the row field and a label for each.`);

export const BarChartApi = {
  name: 'BarChart',
  schema: z
    .object({
      data: DATA('/byRegion'),
      x: X('Field of each row that names the category, e.g. "region".'),
      series: SERIES(4),
      title: TITLE,
      description: DESCRIPTION,
      emptyText: EMPTY_TEXT,
      stacked: z.boolean().optional().describe('True to stack the series so each bar is their total.'),
      orientation: ORIENTATION.optional().describe(
        '"vertical" draws columns (default); "horizontal" draws bars from the left, best for long names.',
      ),
      format: FORMAT_OF('values'),
      ...COMMON,
    })
    .strict()
    .describe('Bars comparing categories, with one or more series.'),
  metadata: ROWS([X_CATEGORY, SERIES_NUMBERS]),
};

export const DonutChartApi = {
  name: 'DonutChart',
  schema: z
    .object({
      data: DATA('/share'),
      x: X('Field of each row that names the slice.'),
      y: Y('Field of each row that holds the slice size, a number that is not negative.'),
      title: TITLE,
      description: DESCRIPTION,
      emptyText: EMPTY_TEXT,
      format: FORMAT_OF('values'),
      ...COMMON,
    })
    .strict()
    .describe('A ring showing how one whole splits into 6 slices or fewer.'),
  metadata: ROWS([X_CATEGORY, Y_NUMBER]),
};

export const LineChartApi = {
  name: 'LineChart',
  schema: z
    .object({
      data: DATA('/trend'),
      x: X('Field of each row for the horizontal axis, in order, e.g. "month".'),
      series: SERIES(3),
      title: TITLE,
      description: DESCRIPTION,
      emptyText: EMPTY_TEXT,
      normalize: z
        .boolean()
        .optional()
        .describe(
          'True to index every line to 100 at its first non-zero value, so measures on different scales can be compared by trend. The table still shows the real values.',
        ),
      format: FORMAT_OF('values'),
      ...COMMON,
    })
    .strict()
    .describe('Lines showing how one to three numbers change across an ordered field such as time.'),
  metadata: ROWS([X_CATEGORY, SERIES_NUMBERS]),
};

export const AreaChartApi = {
  name: 'AreaChart',
  schema: z
    .object({
      data: DATA('/trend'),
      x: X('Field of each row for the horizontal axis, in order, e.g. "month".'),
      series: SERIES(3),
      title: TITLE,
      description: DESCRIPTION,
      emptyText: EMPTY_TEXT,
      stacked: z
        .boolean()
        .optional()
        .describe(
          'True to stack the series so the top edge is their total: use it for how a total is made up over time.',
        ),
      format: FORMAT_OF('values'),
      ...COMMON,
    })
    .strict()
    .describe('Filled areas showing how numbers change across an ordered field such as time, optionally stacked.'),
  metadata: ROWS([X_CATEGORY, SERIES_NUMBERS]),
};

export const BarListApi = {
  name: 'BarList',
  schema: z
    .object({
      data: DATA('/top'),
      x: X('Field of each row that names the item.'),
      y: Y("Field of each row that holds the item's number. Items are shown largest first; 15 or fewer."),
      title: TITLE,
      description: DESCRIPTION,
      emptyText: EMPTY_TEXT,
      format: FORMAT_OF('values'),
      ...COMMON,
    })
    .strict()
    .describe('A ranking: items with a bar each, largest first.'),
  metadata: ROWS([X_CATEGORY, Y_NUMBER]),
};

export const BarSegmentApi = {
  name: 'BarSegment',
  schema: z
    .object({
      data: DATA('/mix'),
      x: X('Field of each row that names the part.'),
      y: Y("Field of each row that holds the part's size, a number that is not negative. 2 to 6 parts."),
      title: TITLE,
      description: DESCRIPTION,
      emptyText: EMPTY_TEXT,
      format: FORMAT_OF('values'),
      ...COMMON,
    })
    .strict()
    .describe('One bar split into the parts of a whole, with a legend of each value and share.'),
  metadata: ROWS([X_CATEGORY, Y_NUMBER]),
};

export const ScatterChartApi = {
  name: 'ScatterChart',
  schema: z
    .object({
      data: DATA('/points'),
      x: X('Field of each row with the number on the horizontal axis.'),
      y: Y('Field of each row with the number on the vertical axis.'),
      title: TITLE,
      description: DESCRIPTION,
      emptyText: EMPTY_TEXT,
      pointLabel: z
        .string()
        .optional()
        .describe('Field of each row that names its point (shown on hover), e.g. "name".'),
      xFormat: FORMAT_OF('x values'),
      format: FORMAT_OF('y values'),
      ...COMMON,
    })
    .strict()
    .describe('Points on two number axes, to see whether two measures move together.'),
  metadata: ROWS([VALUE('/x', '/xFormat'), Y_NUMBER, {name: '/pointLabel', type: 'text'}]),
};

export const RadarChartApi = {
  name: 'RadarChart',
  schema: z
    .object({
      data: DATA('/profile'),
      x: X('Field of each row that names the spoke, e.g. "skill".'),
      series: SERIES(3),
      title: TITLE,
      description: DESCRIPTION,
      emptyText: EMPTY_TEXT,
      format: FORMAT_OF('values'),
      ...COMMON,
    })
    .strict()
    .describe('Up to three series compared across 4 to 8 spokes that share one scale.'),
  metadata: ROWS([X_CATEGORY, SERIES_NUMBERS]),
};

export const SparklineApi = {
  name: 'Sparkline',
  schema: z
    .object({
      data: DATA('/spark'),
      y: Y('Field of each row that holds the number to draw.'),
      title: TITLE,
      description: DESCRIPTION,
      emptyText: EMPTY_TEXT,
      x: z.string().optional().describe('Field of each row that orders the points, e.g. "month"; shown in the table.'),
      tone: conditional(TONE)
        .optional()
        .describe(
          'Line color: "success" when the trend is favourable, "error" when not, "warning" for attention. Default "neutral".',
        ),
      format: FORMAT_OF('values'),
      ...COMMON,
    })
    .strict()
    .describe('A tiny trend line with no axes, for next to a headline number.'),
  metadata: ROWS([Y_NUMBER, X_CATEGORY]),
};
