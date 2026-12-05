import {createComponentImplementation} from '@a2ui/react';
import {Chart, useChart} from '@chakra-ui/charts';
import {Bar, BarChart as RechartsBarChart, CartesianGrid, Legend, Tooltip, XAxis, YAxis} from 'recharts';
import {axisLabel, useA2uiTheme} from '@jwcarman/a2ui-chakra';
import {BarChartApi} from './catalog/apis';
import {ChartFrame} from './chart-frame';
import {
  Waiting,
  cap,
  colorAt,
  isPending,
  rowsOf,
  seriesData,
  seriesOf,
  seriesTable,
  textOf,
  useChartValues,
} from './common';

/** Bars comparing categories, one per series, optionally stacked, as columns or (horizontal) as ranked bars. */
export const ChakraBarChart = createComponentImplementation(BarChartApi, ({props}) => {
  const {chartColors} = useA2uiTheme();
  const rows = rowsOf(props.data);
  const series = seriesOf(props.series, 4);
  const {x} = props;
  const {plot, tick, tip} = useChartValues(
    props.format,
    rows,
    series.map(s => s.key),
  );
  const horizontal = props.orientation === 'horizontal';
  const data = seriesData(rows, x, series, plot);
  const chart = useChart({
    data,
    series: series.map((s, i) => ({
      name: s.key,
      color: colorAt(chartColors, i),
      label: s.label,
      stackId: props.stacked ? 'a' : undefined,
    })),
  });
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
  // A horizontal chart grows with its bars: one band per row, one bar per series unless they stack.
  const barsPerRow = props.stacked ? 1 : Math.max(1, series.length);
  const height = horizontal ? `${Math.max(160, data.length * 36 * barsPerRow)}px` : '280px';
  return (
    <ChartFrame
      title={title}
      description={textOf(props.description)}
      table={{
        columns: [{key: x, label: cap(x)}, ...series.map(s => ({key: s.key, label: s.label, format: tip}))],
        rows: seriesTable(rows, x, series, plot),
      }}
    >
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
              <XAxis type="number" axisLine={false} tickLine={false} tickFormatter={tick} />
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
                tickFormatter={axisLabel}
              />
              <YAxis type="number" axisLine={false} tickLine={false} tickFormatter={tick} width={64} />
            </>
          )}
          <Tooltip
            cursor={{fill: chart.color('bg.muted')}}
            animationDuration={100}
            content={<Chart.Tooltip formatter={tip} />}
          />
          {chart.series.map(s => (
            <Bar
              key={String(s.name)}
              isAnimationActive={false}
              dataKey={chart.key(String(s.name))}
              stackId={s.stackId}
              fill={chart.color(s.color)}
              radius={props.stacked ? 0 : 4}
              label={label}
            />
          ))}
          {series.length > 1 ? <Legend content={<Chart.Legend />} /> : null}
        </RechartsBarChart>
      </Chart.Root>
    </ChartFrame>
  );
});
