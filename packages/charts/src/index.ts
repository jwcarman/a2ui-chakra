import type {CollectionUi} from '@jwcarman/a2ui-chakra';
import {ChakraAreaChart} from './area-chart';
import {ChakraBarChart} from './bar-chart';
import {ChakraBarList} from './bar-list';
import {ChakraBarSegment} from './bar-segment';
import {ChakraDonutChart} from './donut-chart';
import {ChakraLineChart} from './line-chart';
import {ChakraRadarChart} from './radar';
import {ChakraScatterChart} from './scatter';
import {ChakraSparkline} from './sparkline';

export {ChartFrame} from './chart-frame';
export type {ChartTable, TableColumn} from './chart-frame';
export {ChakraAreaChart} from './area-chart';
export {ChakraBarChart} from './bar-chart';
export {ChakraBarList} from './bar-list';
export {ChakraBarSegment} from './bar-segment';
export {ChakraDonutChart} from './donut-chart';
export {ChakraLineChart} from './line-chart';
export {ChakraRadarChart} from './radar';
export {ChakraScatterChart} from './scatter';
export {ChakraSparkline} from './sparkline';

/** The Chakra implementations of the `charts` collection, matched to it by name. */
export const chartsUi: CollectionUi = {
  name: 'charts',
  implementations: [
    ChakraBarChart,
    ChakraDonutChart,
    ChakraLineChart,
    ChakraAreaChart,
    ChakraBarList,
    ChakraBarSegment,
    ChakraScatterChart,
    ChakraRadarChart,
    ChakraSparkline,
  ],
};
