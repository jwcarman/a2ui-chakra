import {createComponentImplementation} from '@a2ui/react';
import {Box, Flex, Text} from '@chakra-ui/react';
import {Chart, useChart} from '@chakra-ui/charts';
import {Bar, BarChart, CartesianGrid, Pie, PieChart, Rectangle, Sector, Tooltip, XAxis, YAxis} from 'recharts';
import type {BarShapeProps, PieSectorShapeProps} from 'recharts';
import {keyed, useA2uiTheme, useFormatter} from '@jwcarman/a2ui-chakra';
import {ChartApi} from './catalog/apis';
import {Waiting, colorAt, isPending, labelled} from './common';
import {PlainTable} from './plain-table';
import {Switchable} from './switchable';
import type {View} from './switchable';

/** Ranked bars, or a donut for a share of a whole, with a Table view of the same rows. */
export const ChakraChart = createComponentImplementation(ChartApi, ({props}) => {
  const {chartColors} = useA2uiTheme();
  const {nice} = useFormatter();
  const donutKind = props.kind === 'donut';
  // The agent writes these rows; skip any that are not {label, value} instead of crashing the whole page.
  // One color for ranked bars (the length is the message); a donut needs a color per slice to tell them apart.
  const data = labelled(props.data).map((d, i) => ({...d, color: donutKind ? colorAt(chartColors, i) : colorAt(chartColors, 0)}));
  const chart = useChart({data, series: [{name: 'value', color: colorAt(chartColors, 0)}]});
  const fmt = (n: number) => nice(n, props.unit, props.suffix);
  // Each bar and slice takes its row's color (the deprecated <Cell> children did this before Recharts 3).
  const fillAt = (i: number) => chart.color(chart.data[i]?.color);
  const title = props.title ? String(props.title) : undefined;
  if (isPending(props.data)) return <Waiting title={title} h="200px" />;
  const donut = (
    <Flex gap="6" align="center" wrap="wrap">
      <Chart.Root boxSize="48" chart={chart}>
        <PieChart responsive>
          <Tooltip cursor={false} animationDuration={100} content={<Chart.Tooltip hideLabel />} />
          <Pie data={chart.data} dataKey={chart.key('value')} nameKey="label" innerRadius="60%" outerRadius="100%" isAnimationActive={false}
            shape={(p: PieSectorShapeProps) => <Sector {...p} fill={fillAt(p.index)} />} />
        </PieChart>
      </Chart.Root>
      <Flex direction="column" gap="1">
        {keyed(data).map(({key, item: d}) => (
          <Flex key={key} gap="2" align="center">
            <Box boxSize="3" rounded="sm" bg={d.color} />
            <Text fontSize="sm">{d.label}</Text>
            <Text fontSize="sm" fontWeight="semibold">
              {fmt(d.value)}
            </Text>
          </Flex>
        ))}
      </Flex>
    </Flex>
  );
  // Horizontal bars: ranked categories read best with their labels on the left.
  const bars = (
    <Chart.Root chart={chart} h={`${Math.max(160, data.length * 36)}px`}>
      <BarChart responsive data={chart.data} layout="vertical" margin={{left: 8, right: 56}}>
        <CartesianGrid stroke={chart.color('border.muted')} horizontal={false} />
        <XAxis type="number" domain={[(min: number) => Math.min(0, min), 'auto']} axisLine={false} tickLine={false} tickFormatter={fmt} />
        <YAxis type="category" dataKey={chart.key('label')} axisLine={false} tickLine={false} width={120} interval={0} />
        <Tooltip cursor={{fill: chart.color('bg.muted')}} animationDuration={100} content={<Chart.Tooltip hideLabel />} />
        <Bar dataKey={chart.key('value')} isAnimationActive={false} radius={4} label={{position: 'right', formatter: (v: unknown) => fmt(Number(v)), fontSize: 'var(--chakra-font-sizes-xs)', fill: chart.color('fg')}}
          shape={(p: BarShapeProps) => <Rectangle {...p} fill={fillAt(p.index)} />} />
      </BarChart>
    </Chart.Root>
  );
  const table = <PlainTable cols={[{label: 'Item'}, {label: 'Value', num: true}]} rows={data.map(d => [d.label, fmt(d.value)])} />;
  const views: View[] = donutKind
    ? [
        {id: 'donut', label: 'Donut', node: donut},
        {id: 'bars', label: 'Bars', node: bars},
        {id: 'table', label: 'Table', node: table},
      ]
    : [
        {id: 'bars', label: 'Bars', node: bars},
        {id: 'table', label: 'Table', node: table},
      ];
  return <Switchable title={title} views={views} />;
});
