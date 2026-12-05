import {createComponentImplementation} from '@a2ui/react';
import {Chart, useChart} from '@chakra-ui/charts';
import {Area, AreaChart as RechartsAreaChart, YAxis} from 'recharts';
import {paletteFor, resolveChoice, useA2uiTheme} from '@jwcarman/a2ui-chakra';
import {SparklineApi} from './catalog/apis';
import {ChartFrame} from './chart-frame';
import {Waiting, cap, colorAt, isPending, rowsOf, textOf, useChartValues} from './common';

/** A tiny trend line with no axes; its tone colors the line. */
export const ChakraSparkline = createComponentImplementation(SparklineApi, ({props}) => {
  const {chartColors} = useA2uiTheme();
  const {x, y} = props;
  const tone = resolveChoice(props.tone);
  const color = tone && tone !== 'neutral' ? `${paletteFor(tone)}.fg` : colorAt(chartColors, 0);
  const all = rowsOf(props.data);
  const {plot, tip} = useChartValues(props.format, all, [y]);
  const rows = all.filter(r => plot(r[y]) !== undefined);
  const data = rows.map((r, i) => ({i, value: plot(r[y])}));
  const chart = useChart({data, series: [{name: 'value', color}]});
  const title = textOf(props.title);
  if (isPending(props.data)) return <Waiting title={title} h="40px" />;
  return (
    <ChartFrame
      emptyText={textOf(props.emptyText)}
      title={title}
      description={textOf(props.description)}
      table={{columns: [...(x ? [{key: x, label: cap(x)}] : []), {key: y, label: cap(y), format: tip}], rows}}
    >
      <Chart.Root chart={chart} h="10" maxW="48">
        <RechartsAreaChart responsive data={chart.data} margin={{top: 2, bottom: 2, left: 0, right: 0}}>
          <YAxis hide domain={['dataMin', 'dataMax']} />
          <Area
            type="monotone"
            isAnimationActive={false}
            dataKey={chart.key('value')}
            stroke={chart.color(color)}
            strokeWidth={2}
            fill={chart.color(color)}
            fillOpacity={0.15}
            dot={false}
          />
        </RechartsAreaChart>
      </Chart.Root>
    </ChartFrame>
  );
});
