import {createComponentImplementation} from '@a2ui/react';
import {Chart, useChart} from '@chakra-ui/charts';
import {
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart as RechartsRadarChart,
  Tooltip,
} from 'recharts';
import {useA2uiTheme} from '@jwcarman/a2ui-chakra';
import {RadarChartApi} from './catalog/apis';
import {ChartFrame} from './chart-frame';
import {
  Waiting,
  cap,
  seriesColor,
  isPending,
  rowsOf,
  seriesData,
  seriesOf,
  seriesTable,
  textOf,
  useChartValues,
} from './common';

/** Up to three series compared across the spokes named by `x`, all on one scale. */
export const ChakraRadarChart = createComponentImplementation(RadarChartApi, ({props}) => {
  const {chartColors} = useA2uiTheme();
  const rows = rowsOf(props.data);
  const series = seriesOf(props.series, 3);
  const {x} = props;
  const {plot, tick, tip} = useChartValues(
    props.format,
    rows,
    series.map(s => s.key),
  );
  const data = seriesData(rows, x, series, plot);
  const chart = useChart({
    data,
    series: series.map((s, i) => ({name: s.key, color: seriesColor(s, chartColors, i), label: s.label})),
  });
  const title = textOf(props.title);
  if (isPending(props.data)) return <Waiting title={title} h="320px" />;
  return (
    <ChartFrame
      emptyText={textOf(props.emptyText)}
      title={title}
      description={textOf(props.description)}
      table={{
        columns: [{key: x, label: cap(x)}, ...series.map(s => ({key: s.key, label: s.label, format: tip}))],
        rows: seriesTable(rows, x, series, plot),
      }}
    >
      <Chart.Root chart={chart} h="320px" maxW="lg">
        <RechartsRadarChart responsive data={chart.data}>
          <PolarGrid stroke={chart.color('border')} />
          <PolarAngleAxis dataKey={chart.key(x)} />
          <PolarRadiusAxis tickFormatter={tick} />
          <Tooltip animationDuration={100} content={<Chart.Tooltip formatter={tip} />} />
          {chart.series.map(s => (
            <Radar
              key={String(s.name)}
              isAnimationActive={false}
              dataKey={chart.key(String(s.name))}
              stroke={chart.color(s.color)}
              fill={chart.color(s.color)}
              fillOpacity={0.25}
            />
          ))}
          {series.length > 1 ? <Legend content={<Chart.Legend />} itemSorter={null} /> : null}
        </RechartsRadarChart>
      </Chart.Root>
    </ChartFrame>
  );
});
