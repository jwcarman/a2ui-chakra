import {createComponentImplementation} from '@a2ui/react';
import {Chart, useChart} from '@chakra-ui/charts';
import {Bar, BarChart as RechartsBarChart, CartesianGrid, Legend, Tooltip, XAxis, YAxis} from 'recharts';
import {axisLabel, useA2uiTheme} from '@jwcarman/a2ui-chakra';
import {BarChartApi} from './catalog/apis';
import {ChartFrame} from './chart-frame';
import {Waiting, chartSeries, isPending, textOf, useSeriesChart} from './common';
import {valueAxis} from './ticks';

/** Bars comparing categories, one per series, optionally stacked, as columns or (horizontal) as ranked bars. */
export const ChakraBarChart = createComponentImplementation(BarChartApi, ({props}) => {
  const {chartColors} = useA2uiTheme();
  const {x} = props;
  const {series, tick, tip, data, table} = useSeriesChart(props, 4);
  const horizontal = props.orientation === 'horizontal';
  const chart = useChart({data, series: chartSeries(series, chartColors, props.stacked)});
  const axis = valueAxis(
    data,
    series.map(s => s.key),
    {integer: props.format === 'integer', zero: true, stacked: props.stacked},
  );
  const title = textOf(props.title);
  if (isPending(props.data)) return <Waiting title={title} />;
  const labelled = series.length === 1 && !props.stacked;
  const label = labelled
    ? {
        position: horizontal ? ('right' as const) : ('top' as const),
        formatter: tip,
        fontSize: 'var(--chakra-font-sizes-xs)',
        fill: chart.color('fg'),
      }
    : false;
  const grid = chart.color('border.muted');
  // Only a bar's far end is rounded, and in a stack only the top segment's, so every bar meets its baseline square.
  const end: [number, number, number, number] = horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0];
  const last = chart.series.length - 1;
  // A horizontal chart grows with its bars: one band per row, one bar per series unless they stack.
  const barsPerRow = props.stacked ? 1 : Math.max(1, series.length);
  const height = horizontal ? `${Math.max(160, data.length * 36 * barsPerRow)}px` : '280px';
  return (
    <ChartFrame emptyText={textOf(props.emptyText)} title={title} description={textOf(props.description)} table={table}>
      <Chart.Root chart={chart} h={height}>
        <RechartsBarChart
          responsive
          data={chart.data}
          layout={horizontal ? 'vertical' : 'horizontal'}
          margin={{left: 8, right: horizontal ? 56 : 16}}
        >
          <CartesianGrid stroke={grid} horizontal={!horizontal} vertical={horizontal} />
          {horizontal ? (
            <>
              <XAxis type="number" axisLine={false} tickLine={false} tickFormatter={tick} {...axis} />
              <YAxis
                type="category"
                dataKey={chart.key(x)}
                axisLine={false}
                tickLine={false}
                width={120}
                interval={0}
                tickFormatter={axisLabel}
              />
            </>
          ) : (
            <>
              <XAxis
                type="category"
                dataKey={chart.key(x)}
                axisLine={false}
                tickLine={false}
                interval={0}
                tickFormatter={axisLabel}
              />
              <YAxis type="number" axisLine={false} tickLine={false} tickFormatter={tick} width={64} {...axis} />
            </>
          )}
          <Tooltip
            cursor={{fill: chart.color('bg.muted')}}
            animationDuration={100}
            content={<Chart.Tooltip formatter={tip} />}
          />
          {chart.series.map((s, i) => (
            <Bar
              key={String(s.name)}
              isAnimationActive={false}
              dataKey={chart.key(String(s.name))}
              stackId={s.stackId}
              fill={chart.color(s.color)}
              radius={!props.stacked || i === last ? end : 0}
              label={label}
            />
          ))}
          {series.length > 1 ? <Legend content={<Chart.Legend />} itemSorter={null} /> : null}
        </RechartsBarChart>
      </Chart.Root>
    </ChartFrame>
  );
});
