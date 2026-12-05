import {createComponentImplementation} from '@a2ui/react';
import {Box, Flex, Text} from '@chakra-ui/react';
import {Chart, useChart} from '@chakra-ui/charts';
import {Pie, PieChart, Sector, Tooltip} from 'recharts';
import type {PieSectorShapeProps} from 'recharts';
import {keyed, useA2uiTheme} from '@jwcarman/a2ui-chakra';
import {DonutChartApi} from './catalog/apis';
import {ChartFrame} from './chart-frame';
import {Waiting, colorAt, isPending, partsOf, textOf, useSliceChart} from './common';

/** A ring for the parts of a whole, one color per slice, with a legend of each value. */
export const ChakraDonutChart = createComponentImplementation(DonutChartApi, ({props}) => {
  const {chartColors} = useA2uiTheme();
  const {tip, slices, columns} = useSliceChart(props);
  const data = partsOf(slices, chartColors);
  const chart = useChart({data, series: [{name: 'value', color: colorAt(chartColors, 0)}]});
  const title = textOf(props.title);
  if (isPending(props.data)) return <Waiting title={title} h="200px" />;
  return (
    <ChartFrame
      emptyText={textOf(props.emptyText)}
      title={title}
      description={textOf(props.description)}
      table={{columns, rows: data}}
    >
      <Flex gap="6" align="center" wrap="wrap">
        <Chart.Root boxSize="48" chart={chart}>
          <PieChart responsive>
            <Tooltip cursor={false} animationDuration={100} content={<Chart.Tooltip hideLabel formatter={tip} />} />
            <Pie
              data={chart.data}
              dataKey={chart.key('value')}
              nameKey="name"
              innerRadius="60%"
              outerRadius="100%"
              isAnimationActive={false}
              shape={(p: PieSectorShapeProps) => <Sector {...p} fill={chart.color(chart.data[p.index]?.color)} />}
            />
          </PieChart>
        </Chart.Root>
        <Flex direction="column" gap="1">
          {keyed(data).map(({key, item: d}) => (
            <Flex key={key} gap="2" align="center">
              <Box boxSize="3" rounded="sm" bg={d.color} />
              <Text fontSize="sm">{d.name}</Text>
              <Text fontSize="sm" fontWeight="semibold">
                {tip(d.shown)}
              </Text>
            </Flex>
          ))}
        </Flex>
      </Flex>
    </ChartFrame>
  );
});
