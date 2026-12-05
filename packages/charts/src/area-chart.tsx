import {createComponentImplementation} from '@a2ui/react';
import {Chart, useChart} from '@chakra-ui/charts';
import {Area, AreaChart as RechartsAreaChart, CartesianGrid, Legend, Tooltip, XAxis, YAxis} from 'recharts';
import {axisLabel, useA2uiTheme} from '@jwcarman/a2ui-chakra';
import {AreaChartApi} from './catalog/apis';
import {ChartFrame} from './chart-frame';
import {Waiting, chartSeries, isPending, textOf, useSeriesChart} from './common';
import {valueAxis} from './ticks';

/** Up to three areas over an ordered field, optionally stacked into a total. */
export const ChakraAreaChart = createComponentImplementation(AreaChartApi, ({props}) => {
  const {chartColors} = useA2uiTheme();
  const {x} = props;
  const {series, tick, tip, data, table} = useSeriesChart(props, 3);
  const chart = useChart({data, series: chartSeries(series, chartColors, props.stacked)});
  const axis = valueAxis(
    data,
    series.map(s => s.key),
    {integer: props.format === 'integer', zero: true, stacked: props.stacked},
  );
  const title = textOf(props.title);
  if (isPending(props.data)) return <Waiting title={title} />;
  return (
    <ChartFrame emptyText={textOf(props.emptyText)} title={title} description={textOf(props.description)} table={table}>
      <Chart.Root chart={chart} h="280px">
        <RechartsAreaChart responsive data={chart.data} margin={{left: 8, right: 16}}>
          <CartesianGrid stroke={chart.color('border.muted')} vertical={false} />
          <XAxis dataKey={chart.key(x)} axisLine={false} tickLine={false} tickFormatter={axisLabel} />
          <YAxis axisLine={false} tickLine={false} tickFormatter={tick} width={64} {...axis} />
          <Tooltip animationDuration={100} cursor={false} content={<Chart.Tooltip formatter={tip} />} />
          {chart.series.map(s => (
            <Area
              key={String(s.name)}
              type="monotone"
              isAnimationActive={false}
              dataKey={chart.key(String(s.name))}
              stackId={s.stackId}
              stroke={chart.color(s.color)}
              strokeWidth={2}
              fill={chart.color(s.color)}
              fillOpacity={0.25}
            />
          ))}
          {series.length > 1 ? <Legend content={<Chart.Legend />} itemSorter={null} /> : null}
        </RechartsAreaChart>
      </Chart.Root>
    </ChartFrame>
  );
});
