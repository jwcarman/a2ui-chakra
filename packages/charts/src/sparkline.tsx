import {createComponentImplementation} from '@a2ui/react';
import {Chart, useChart} from '@chakra-ui/charts';
import {Area, AreaChart as RechartsAreaChart, YAxis} from 'recharts';
import {useA2uiTheme} from '@jwcarman/a2ui-chakra';
import {SparklineApi} from './catalog/apis';
import {colorAt, rowsOf} from './common';

const TONE_COLOR = new Map<unknown, string>([['good', 'fg.success'], ['bad', 'fg.error']]);

/** A tiny trend line with no axes. While its rows are unset it is an empty box of the same size. */
export const ChakraSparkline = createComponentImplementation(SparklineApi, ({props}) => {
  const y = props.y ?? 'value';
  const {chartColors} = useA2uiTheme();
  const color = TONE_COLOR.get(props.tone) ?? colorAt(chartColors, 0);
  const data = rowsOf(props.data)
    .map((r, i) => ({i, value: Number(r[y])}))
    .filter(d => Number.isFinite(d.value));
  const chart = useChart({data, series: [{name: 'value', color}]});
  return (
    <Chart.Root chart={chart} h="10" maxW="48" aria-hidden="true" aria-busy={props.data === undefined || props.data === null ? 'true' : undefined}>
      <RechartsAreaChart responsive data={chart.data} margin={{top: 2, bottom: 2, left: 0, right: 0}}>
        <YAxis hide domain={['dataMin', 'dataMax']} />
        <Area type="monotone" isAnimationActive={false} dataKey={chart.key('value')} stroke={chart.color(color)} strokeWidth={2} fill={chart.color(color)} fillOpacity={0.15} dot={false} />
      </RechartsAreaChart>
    </Chart.Root>
  );
});
