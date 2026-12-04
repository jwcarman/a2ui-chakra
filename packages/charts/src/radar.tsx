import {createComponentImplementation} from '@a2ui/react';
import {Chart, useChart} from '@chakra-ui/charts';
import {Legend, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart as RechartsRadarChart, Tooltip} from 'recharts';
import {useA2uiTheme} from '@jwcarman/a2ui-chakra';
import {RadarChartApi} from './catalog/apis';
import {Titled, Waiting, isPending, rowsOf, seriesOf} from './common';

/** Up to three series compared across the spokes named by `axis`, all on one scale. */
export const ChakraRadarChart = createComponentImplementation(RadarChartApi, ({props}) => {
  const {chartColors} = useA2uiTheme();
  const series = seriesOf(props.series, 3);
  const axis = props.axis;
  const data = rowsOf(props.data).map(r => ({[axis]: String(r[axis] ?? ''), ...Object.fromEntries(series.map(s => [s.key, Number(r[s.key])]))}));
  const chart = useChart({data, series: series.map((s, i) => ({name: s.key, color: chartColors[i % chartColors.length] ?? 'blue.solid', label: s.label}))});
  const title = props.title ? String(props.title) : undefined;
  if (isPending(props.data)) return <Waiting title={title} h="320px" />;
  return (
    <Titled title={title}>
      <Chart.Root chart={chart} h="320px" maxW="lg">
        <RechartsRadarChart responsive data={chart.data}>
          <PolarGrid stroke={chart.color('border')} />
          <PolarAngleAxis dataKey={chart.key(axis)} />
          <PolarRadiusAxis />
          <Tooltip animationDuration={100} content={<Chart.Tooltip />} />
          {chart.series.map(s => (
            <Radar key={String(s.name)} isAnimationActive={false} dataKey={chart.key(String(s.name))} stroke={chart.color(s.color)} fill={chart.color(s.color)} fillOpacity={0.25} />
          ))}
          {series.length > 1 ? <Legend content={<Chart.Legend />} /> : null}
        </RechartsRadarChart>
      </Chart.Root>
    </Titled>
  );
});
