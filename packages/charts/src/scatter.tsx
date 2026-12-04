import {createComponentImplementation} from '@a2ui/react';
import {Box, Text} from '@chakra-ui/react';
import {Chart, useChart} from '@chakra-ui/charts';
import {CartesianGrid, Scatter, ScatterChart as RechartsScatterChart, Tooltip, XAxis, YAxis} from 'recharts';
import {toText, useA2uiTheme, useFormatter} from '@jwcarman/a2ui-chakra';
import {ScatterChartApi} from './catalog/apis';
import {Titled, Waiting, colorAt, finite, isPending, rowsOf} from './common';
import type {Row} from './common';

/** Points on two numeric axes. Rows without a numeric x and y are skipped. */
export const ChakraScatterChart = createComponentImplementation(ScatterChartApi, ({props}) => {
  const {chartColors} = useA2uiTheme();
  const {format} = useFormatter();
  const {x, y} = props;
  const color = colorAt(chartColors, 0);
  const data = rowsOf(props.data).filter(r => finite(r[x]) && finite(r[y]));
  const chart = useChart({data, series: [{name: y, color}]});
  const xf = (v: number) => format(v, props.xFormat ?? 'int');
  const yf = (v: number) => format(v, props.yFormat ?? 'int');
  const title = props.title ? String(props.title) : undefined;
  if (isPending(props.data)) return <Waiting title={title} h="320px" />;
  return (
    <Titled title={title}>
      <Chart.Root chart={chart} h="320px">
        <RechartsScatterChart responsive margin={{left: 8, right: 16, bottom: 16}}>
          <CartesianGrid stroke={chart.color('border.muted')} />
          <XAxis
            type="number"
            dataKey={x}
            name={props.xLabel ?? x}
            domain={['auto', 'auto']}
            tickFormatter={xf}
            axisLine={false}
            tickLine={false}
            label={props.xLabel ? {value: props.xLabel, position: 'insideBottom', offset: -8} : undefined}
          />
          <YAxis
            type="number"
            dataKey={y}
            name={props.yLabel ?? y}
            domain={['auto', 'auto']}
            tickFormatter={yf}
            axisLine={false}
            tickLine={false}
            width={64}
            label={props.yLabel ? {value: props.yLabel, angle: -90, position: 'insideLeft'} : undefined}
          />
          <Tooltip
            cursor={{strokeDasharray: '3 3'}}
            animationDuration={100}
            content={({payload}) => {
              const p = payload?.[0]?.payload as Row | undefined;
              if (!p) return null;
              const name = props.pointLabel ? p[props.pointLabel] : undefined;
              return (
                <Box bg="bg.panel" borderWidth="1px" rounded="md" shadow="md" px="3" py="2" fontSize="sm">
                  {name != null ? <Text fontWeight="semibold">{toText(name)}</Text> : null}
                  <Text>
                    {props.xLabel ?? x}: {xf(Number(p[x]))}
                  </Text>
                  <Text>
                    {props.yLabel ?? y}: {yf(Number(p[y]))}
                  </Text>
                </Box>
              );
            }}
          />
          <Scatter data={chart.data} isAnimationActive={false} fill={chart.color(color)} />
        </RechartsScatterChart>
      </Chart.Root>
    </Titled>
  );
});
