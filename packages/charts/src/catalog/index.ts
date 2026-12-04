import type {Collection} from '@jwcarman/a2ui-chakra/catalog';
import {AreaChartApi, BarListApi, BarSegmentApi, ChartApi, LineChartApi, RadarChartApi, ScatterChartApi, SparklineApi} from './apis';
import {validate} from './validate';

export {AreaChartApi, BarListApi, BarSegmentApi, ChartApi, LineChartApi, RadarChartApi, ScatterChartApi, SparklineApi} from './apis';

const INSTRUCTIONS = `Prefer the chart components over Text when showing figures. Choose by the question:
- Sparkline: the trend over time of a single headline number; place it inside the same Card or Row as that number.
- LineChart: a trend over time, one or two lines. AreaChart: a trend where volume matters, or (stacked) how a total is made up over time.
- BarList: a ranking ("top 10", "which are biggest"): best for long names or more than 6 items. Chart (bar): a short comparison of up to 6 categories.
- BarSegment: how one whole splits into 2 to 6 parts, as one bar. Chart (donut): the same, as a ring.
- ScatterChart: whether two measures move together across items (spend vs return rate, price vs units).
- RadarChart: comparing a few items across 4 to 8 measures on one scale. Rare: prefer a table.`;

/** Chart, LineChart, AreaChart, Sparkline, BarList, BarSegment, ScatterChart and RadarChart, with guidance for the agent and a check that bound rows have the fields each chart reads. */
export const charts: Collection = {
  name: 'charts',
  apis: [ChartApi, LineChartApi, AreaChartApi, SparklineApi, BarListApi, BarSegmentApi, ScatterChartApi, RadarChartApi],
  instructions: INSTRUCTIONS,
  validate,
};
