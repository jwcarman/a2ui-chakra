import type {Collection} from '@jwcarman/a2ui-chakra/catalog';
import {
  AreaChartApi,
  BarChartApi,
  BarListApi,
  BarSegmentApi,
  DonutChartApi,
  LineChartApi,
  RadarChartApi,
  ScatterChartApi,
  SparklineApi,
} from './apis';
import {validate} from './validate';

export {
  AreaChartApi,
  BarChartApi,
  BarListApi,
  BarSegmentApi,
  DonutChartApi,
  LineChartApi,
  RadarChartApi,
  ScatterChartApi,
  SparklineApi,
} from './apis';

const INSTRUCTIONS = `Charts: every chart takes rows in data and names the fields it reads: x for the category, time or slice name, y for one number field, series for several. Every field must exist on the rows, and y and series fields must hold numbers (under format money, {"minorUnits", "currency"} amounts, all in one currency). Every chart has a Chart/Table toggle, so the numbers are always visible. Choose by the question:
- Sparkline: the trend of a single headline number; place it inside the same Card or Row as that number.
- LineChart: a trend over time, one to three lines. AreaChart: a trend where volume matters, or (stacked) how a total is made up over time.
- BarChart: a comparison of up to 6 categories, with one or more series. BarList: a ranking ("top 10"), best for long names or more than 6 items.
- DonutChart: how one whole splits into 6 slices or fewer, as a ring. BarSegment: the same, as one bar.
- ScatterChart: whether two measures move together across items.
- RadarChart: comparing a few items across 4 to 8 measures on one scale. Rare: prefer a table.
A percent format reads fractions: 0.25 is 25%.`;

/** BarChart, DonutChart, LineChart, AreaChart, BarList, BarSegment, ScatterChart, RadarChart and Sparkline, with guidance for the agent and a check that bound rows have the fields each chart reads. */
export const charts: Collection = {
  name: 'charts',
  apis: [
    BarChartApi,
    DonutChartApi,
    LineChartApi,
    AreaChartApi,
    BarListApi,
    BarSegmentApi,
    ScatterChartApi,
    RadarChartApi,
    SparklineApi,
  ],
  instructions: INSTRUCTIONS,
  validate,
};
