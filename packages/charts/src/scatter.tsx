import {createComponentImplementation} from '@a2ui/react';
import {Box, Text} from '@chakra-ui/react';
import {Chart, useChart} from '@chakra-ui/charts';
import {CartesianGrid, Scatter, ScatterChart as RechartsScatterChart, Tooltip, XAxis, YAxis} from 'recharts';
import {toText, useA2uiTheme} from '@jwcarman/a2ui-chakra';
import {ScatterChartApi} from './catalog/apis';
import {ChartFrame} from './chart-frame';
import type {TableColumn} from './chart-frame';
import {Waiting, cap, colorAt, isPending, rowsOf, textOf, useChartValues} from './common';
import type {Row} from './common';

/**
 * Points on two numeric axes; `format` applies to y, `xFormat` to x. Rows without a drawable x and y are skipped. Each
 * point keeps its row, so the tooltip and table show the values as the row holds them (money exactly).
 */
export const ChakraScatterChart = createComponentImplementation(ScatterChartApi, ({props}) => {
  const {chartColors} = useA2uiTheme();
  const {x, y, pointLabel} = props;
  const color = colorAt(chartColors, 0);
  const all = rowsOf(props.data);
  const xs = useChartValues(props.xFormat, all, [x]);
  const ys = useChartValues(props.format, all, [y]);
  const rows = all.filter(r => xs.plot(r[x]) !== undefined && ys.plot(r[y]) !== undefined);
  const data = rows.map(row => ({[x]: xs.plot(row[x]), [y]: ys.plot(row[y]), row}));
  const chart = useChart({data, series: [{name: y, color}]});
  const title = textOf(props.title);
  if (isPending(props.data)) return <Waiting title={title} h="320px" />;
  const columns: TableColumn[] = [
    ...(pointLabel ? [{key: pointLabel, label: cap(pointLabel)}] : []),
    {key: x, label: cap(x), format: xs.tip},
    {key: y, label: cap(y), format: ys.tip},
  ];
  return (
    <ChartFrame
      emptyText={textOf(props.emptyText)}
      title={title}
      description={textOf(props.description)}
      table={{columns, rows}}
    >
      <Chart.Root chart={chart} h="320px">
        <RechartsScatterChart responsive margin={{left: 8, right: 16, bottom: 16}}>
          <CartesianGrid stroke={chart.color('border.muted')} />
          <XAxis
            type="number"
            dataKey={x}
            name={x}
            domain={['auto', 'auto']}
            tickFormatter={xs.tick}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            type="number"
            dataKey={y}
            name={y}
            domain={['auto', 'auto']}
            tickFormatter={ys.tick}
            axisLine={false}
            tickLine={false}
            width={64}
          />
          <Tooltip
            cursor={{strokeDasharray: '3 3'}}
            animationDuration={100}
            content={({payload}) => {
              const p = (payload?.[0]?.payload as {row?: Row} | undefined)?.row;
              if (!p) return null;
              const name = pointLabel ? p[pointLabel] : undefined;
              return (
                <Box bg="bg.panel" borderWidth="1px" rounded="md" shadow="md" px="3" py="2" fontSize="sm">
                  {name != null ? <Text fontWeight="semibold">{toText(name)}</Text> : null}
                  <Text>
                    {x}: {xs.tip(p[x])}
                  </Text>
                  <Text>
                    {y}: {ys.tip(p[y])}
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
