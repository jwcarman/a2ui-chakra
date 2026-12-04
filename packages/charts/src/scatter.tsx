import {createComponentImplementation} from '@a2ui/react';
import {Box, Text} from '@chakra-ui/react';
import {Chart, useChart} from '@chakra-ui/charts';
import {CartesianGrid, Scatter, ScatterChart as RechartsScatterChart, Tooltip, XAxis, YAxis} from 'recharts';
import {toText, useA2uiTheme, useFormatter} from '@jwcarman/a2ui-chakra';
import {ScatterChartApi} from './catalog/apis';
import {ChartFrame} from './chart-frame';
import type {TableColumn} from './chart-frame';
import {DEFAULT_FORMAT, Waiting, cap, colorAt, finite, isPending, rowsOf, textOf} from './common';
import type {Row} from './common';

/** Points on two numeric axes; `format` applies to y, `xFormat` to x. Rows without a numeric x and y are skipped. */
export const ChakraScatterChart = createComponentImplementation(ScatterChartApi, ({props}) => {
  const {chartColors} = useA2uiTheme();
  const {format} = useFormatter();
  const {x, y, pointLabel} = props;
  const color = colorAt(chartColors, 0);
  const data = rowsOf(props.data).filter(r => finite(r[x]) && finite(r[y]));
  const chart = useChart({data, series: [{name: y, color}]});
  const xFormat = props.xFormat ?? DEFAULT_FORMAT;
  const yFormat = props.format ?? DEFAULT_FORMAT;
  const xf = (v: unknown) => format(v, xFormat);
  const yf = (v: unknown) => format(v, yFormat);
  const title = textOf(props.title);
  if (isPending(props.data)) return <Waiting title={title} h="320px" />;
  const columns: TableColumn[] = [...(pointLabel ? [{key: pointLabel, label: cap(pointLabel)}] : []), {key: x, label: cap(x), format: xFormat}, {key: y, label: cap(y), format: yFormat}];
  return (
    <ChartFrame title={title} description={textOf(props.description)} table={{columns, rows: data}}>
      <Chart.Root chart={chart} h="320px">
        <RechartsScatterChart responsive margin={{left: 8, right: 16, bottom: 16}}>
          <CartesianGrid stroke={chart.color('border.muted')} />
          <XAxis type="number" dataKey={x} name={x} domain={['auto', 'auto']} tickFormatter={xf} axisLine={false} tickLine={false} />
          <YAxis type="number" dataKey={y} name={y} domain={['auto', 'auto']} tickFormatter={yf} axisLine={false} tickLine={false} width={64} />
          <Tooltip
            cursor={{strokeDasharray: '3 3'}}
            animationDuration={100}
            content={({payload}) => {
              const p = payload?.[0]?.payload as Row | undefined;
              if (!p) return null;
              const name = pointLabel ? p[pointLabel] : undefined;
              return (
                <Box bg="bg.panel" borderWidth="1px" rounded="md" shadow="md" px="3" py="2" fontSize="sm">
                  {name != null ? <Text fontWeight="semibold">{toText(name)}</Text> : null}
                  <Text>
                    {x}: {xf(p[x])}
                  </Text>
                  <Text>
                    {y}: {yf(p[y])}
                  </Text>
                </Box>
              );
            }}
          />
          <Scatter data={chart.data} isAnimationActive={false} fill={chart.color(color)} />
        </RechartsScatterChart>
      </Chart.Root>
    </ChartFrame>
  );
});
