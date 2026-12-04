import type {CollectionUi} from '@jwcarman/a2ui-chakra';
import {ChakraAreaChart, ChakraLineChart} from './line-area';
import {ChakraBarList} from './bar-list';
import {ChakraBarSegment} from './bar-segment';
import {ChakraChart} from './bar-donut';
import {ChakraRadarChart} from './radar';
import {ChakraScatterChart} from './scatter';
import {ChakraSparkline} from './sparkline';

export {ChakraChart} from './bar-donut';
export {ChakraAreaChart, ChakraLineChart} from './line-area';
export {ChakraSparkline} from './sparkline';
export {ChakraBarList} from './bar-list';
export {ChakraBarSegment} from './bar-segment';
export {ChakraScatterChart} from './scatter';
export {ChakraRadarChart} from './radar';

/** The Chakra implementations of the `charts` collection, matched to it by name. */
export const chartsUi: CollectionUi = {
  name: 'charts',
  implementations: [ChakraChart, ChakraLineChart, ChakraAreaChart, ChakraSparkline, ChakraBarList, ChakraBarSegment, ChakraScatterChart, ChakraRadarChart],
};
