import {createComponentImplementation} from '@a2ui/react';
import {Text} from '@chakra-ui/react';
import {Chart, useChart} from '@chakra-ui/charts';
import {CartesianGrid, Legend, Line, LineChart as RechartsLineChart, Tooltip, XAxis, YAxis} from 'recharts';
import {axisLabel, useA2uiTheme, useFormatter} from '@jwcarman/a2ui-chakra';
import {LineChartApi} from './catalog/apis';
import {ChartFrame} from './chart-frame';
import {Waiting, chartSeries, finite, isPending, textOf, useSeriesChart} from './common';
import {valueAxis} from './ticks';

/** The value a normalized line is indexed from: its first finite, non-zero value; undefined when it has none. */
export const indexBase = (rows: ReadonlyArray<Record<string, unknown>>, key: string): number | undefined =>
  rows.map(r => r[key]).find((v): v is number => finite(v) && v !== 0);

/** One to three lines over an ordered field. `normalize` indexes each line to 100 at its first non-zero value; the table keeps the real values. */
export const ChakraLineChart = createComponentImplementation(LineChartApi, ({props}) => {
  const {chartColors} = useA2uiTheme();
  const {format} = useFormatter();
  const {x} = props;
  const {series, tick, tip, data: real, table} = useSeriesChart(props, 3);
  const norm = props.normalize === true;
  // Indexing to 100 at the first non-zero value lets measures on different scales share one axis. A line with no such
  // value has nothing to index from, so it is not drawn.
  const bases = new Map(series.map(s => [s.key, indexBase(real, s.key)]));
  const data = norm
    ? real.map(r => ({
        ...r,
        ...Object.fromEntries(
          series.map(s => {
            const base = bases.get(s.key);
            const v = r[s.key];
            return [s.key, finite(v) && base !== undefined ? (v / base) * 100 : null];
          }),
        ),
      }))
    : real;
  const chart = useChart({data, series: chartSeries(series, chartColors)});
  const yfmt = norm ? (v: unknown) => format(v, 'integer') : tick;
  // A line need not start at zero: its axis spans the drawn values, on round steps.
  const axis = valueAxis(
    data,
    series.map(s => s.key),
    {integer: norm || props.format === 'integer', zero: false},
  );
  // The tooltip shows the real value in the chart's format, like the table. A normalized line draws v / base * 100, so
  // the tooltip reverses that with the base of the series it names (by label, which is what the tooltip passes).
  const baseOf = new Map(series.map(s => [s.label, bases.get(s.key)]));
  const tipfmt = (v: unknown, name: unknown) => {
    const base = norm ? baseOf.get(String(name)) : undefined;
    return tip(base !== undefined && finite(v) ? (v / 100) * base : v);
  };
  const title = textOf(props.title);
  if (isPending(props.data)) return <Waiting title={title} />;
  return (
    <ChartFrame emptyText={textOf(props.emptyText)} title={title} description={textOf(props.description)} table={table}>
      {norm ? (
        <Text fontSize="sm" color="fg.muted" mb="1">
          Each line indexed to 100 at its first non-zero value
        </Text>
      ) : null}
      <Chart.Root chart={chart} h="280px">
        <RechartsLineChart responsive data={chart.data} margin={{left: 8, right: 16}}>
          <CartesianGrid stroke={chart.color('border.muted')} vertical={false} />
          <XAxis dataKey={chart.key(x)} axisLine={false} tickLine={false} tickFormatter={axisLabel} />
          <YAxis
            axisLine={false}
            tickLine={false}
            domain={['auto', 'auto']}
            tickFormatter={yfmt}
            width={64}
            {...axis}
          />
          <Tooltip animationDuration={100} cursor={false} content={<Chart.Tooltip formatter={tipfmt} />} />
          {chart.series.map(s => (
            <Line
              key={String(s.name)}
              isAnimationActive={false}
              dataKey={chart.key(String(s.name))}
              stroke={chart.color(s.color)}
              strokeWidth={2.5}
              dot={{r: 3, fill: chart.color(s.color)}}
            />
          ))}
          <Legend content={<Chart.Legend />} itemSorter={null} />
        </RechartsLineChart>
      </Chart.Root>
    </ChartFrame>
  );
});
