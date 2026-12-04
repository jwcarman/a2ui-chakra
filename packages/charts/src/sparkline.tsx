import {createComponentImplementation} from '@a2ui/react';
import {Chart, useChart} from '@chakra-ui/charts';
import {Area, AreaChart as RechartsAreaChart, YAxis} from 'recharts';
import {SparklineApi} from './catalog/apis';
import {rowsOf} from './common';

const TONE: Record<string, string> = {neutral: 'blue.solid', good: 'green.solid', bad: 'red.solid'};

/** A tiny trend line with no axes. While its rows are unset it is an empty box of the same size. */
export const ChakraSparkline = createComponentImplementation(SparklineApi, ({props}) => {
  const y = props.y ?? 'value';
  const color = TONE[props.tone ?? 'neutral'] ?? 'blue.solid';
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
