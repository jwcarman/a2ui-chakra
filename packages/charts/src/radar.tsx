import {createComponentImplementation} from '@a2ui/react';
import {Chart, useChart} from '@chakra-ui/charts';
import {Legend, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart as RechartsRadarChart, Tooltip} from 'recharts';
import {useA2uiTheme, useFormatter} from '@jwcarman/a2ui-chakra';
import {RadarChartApi} from './catalog/apis';
import {ChartFrame} from './chart-frame';
import {DEFAULT_FORMAT, Waiting, cap, colorAt, isPending, rowsOf, seriesData, seriesOf, textOf} from './common';

/** Up to three series compared across the spokes named by `x`, all on one scale. */
export const ChakraRadarChart = createComponentImplementation(RadarChartApi, ({props}) => {
  const {chartColors} = useA2uiTheme();
  const {format} = useFormatter();
  const series = seriesOf(props.series, 3);
  const {x} = props;
  const f = props.format ?? DEFAULT_FORMAT;
  const data = seriesData(rowsOf(props.data), x, series);
  const chart = useChart({data, series: series.map((s, i) => ({name: s.key, color: colorAt(chartColors, i), label: s.label}))});
  const title = textOf(props.title);
  if (isPending(props.data)) return <Waiting title={title} h="320px" />;
  return (
    <ChartFrame
      title={title}
      description={textOf(props.description)}
      table={{columns: [{key: x, label: cap(x)}, ...series.map(s => ({key: s.key, label: s.label, format: f}))], rows: data}}
    >
      <Chart.Root chart={chart} h="320px" maxW="lg">
        <RechartsRadarChart responsive data={chart.data}>
          <PolarGrid stroke={chart.color('border')} />
          <PolarAngleAxis dataKey={chart.key(x)} />
          <PolarRadiusAxis tickFormatter={v => format(v, f)} />
          <Tooltip animationDuration={100} content={<Chart.Tooltip formatter={(v: unknown) => format(v, f)} />} />
          {chart.series.map(s => (
            <Radar key={String(s.name)} isAnimationActive={false} dataKey={chart.key(String(s.name))} stroke={chart.color(s.color)} fill={chart.color(s.color)} fillOpacity={0.25} />
          ))}
          {series.length > 1 ? <Legend content={<Chart.Legend />} /> : null}
        </RechartsRadarChart>
      </Chart.Root>
    </ChartFrame>
  );
});
