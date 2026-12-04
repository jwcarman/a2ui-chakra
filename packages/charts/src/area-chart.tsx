import {createComponentImplementation} from '@a2ui/react';
import {Chart, useChart} from '@chakra-ui/charts';
import {Area, AreaChart as RechartsAreaChart, CartesianGrid, Legend, Tooltip, XAxis, YAxis} from 'recharts';
import {axisLabel, useA2uiTheme, useFormatter} from '@jwcarman/a2ui-chakra';
import {AreaChartApi} from './catalog/apis';
import {ChartFrame} from './chart-frame';
import {DEFAULT_FORMAT, Waiting, cap, colorAt, isPending, rowsOf, seriesData, seriesOf, textOf} from './common';

/** Up to three areas over an ordered field, optionally stacked into a total. */
export const ChakraAreaChart = createComponentImplementation(AreaChartApi, ({props}) => {
  const {chartColors} = useA2uiTheme();
  const {format} = useFormatter();
  const rows = rowsOf(props.data);
  const series = seriesOf(props.series, 3);
  const {x} = props;
  const f = props.format ?? DEFAULT_FORMAT;
  const data = seriesData(rows, x, series);
  const chart = useChart({
    data,
    series: series.map((s, i) => ({name: s.key, color: colorAt(chartColors, i), label: s.label, stackId: props.stacked ? 'a' : undefined})),
  });
  const title = textOf(props.title);
  if (isPending(props.data)) return <Waiting title={title} />;
  return (
    <ChartFrame
      title={title}
      description={textOf(props.description)}
      table={{columns: [{key: x, label: cap(x)}, ...series.map(s => ({key: s.key, label: s.label, format: f}))], rows: data}}
    >
      <Chart.Root chart={chart} h="280px">
        <RechartsAreaChart responsive data={chart.data} margin={{left: 8, right: 16}}>
          <CartesianGrid stroke={chart.color('border.muted')} vertical={false} />
          <XAxis dataKey={chart.key(x)} axisLine={false} tickLine={false} tickFormatter={axisLabel} />
          <YAxis axisLine={false} tickLine={false} tickFormatter={v => format(v, f)} width={64} />
          <Tooltip animationDuration={100} cursor={false} content={<Chart.Tooltip formatter={(v: unknown) => format(v, f)} />} />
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
          {series.length > 1 ? <Legend content={<Chart.Legend />} /> : null}
        </RechartsAreaChart>
      </Chart.Root>
    </ChartFrame>
  );
});
