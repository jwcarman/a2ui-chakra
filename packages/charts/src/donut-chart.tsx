import {createComponentImplementation} from '@a2ui/react';
import {Box, Flex, Text} from '@chakra-ui/react';
import {Chart, useChart} from '@chakra-ui/charts';
import {Pie, PieChart, Sector, Tooltip} from 'recharts';
import type {PieSectorShapeProps} from 'recharts';
import {keyed, useA2uiTheme} from '@jwcarman/a2ui-chakra';
import {DonutChartApi} from './catalog/apis';
import {ChartFrame} from './chart-frame';
import {Waiting, cap, colorAt, isPending, rowsOf, slices, textOf, useChartValues} from './common';

/** A ring for the parts of a whole, one color per slice, with a legend of each value. */
export const ChakraDonutChart = createComponentImplementation(DonutChartApi, ({props}) => {
  const {chartColors} = useA2uiTheme();
  const rows = rowsOf(props.data);
  const {x, y} = props;
  const {plot, tip} = useChartValues(props.format, rows, [y]);
  const data = slices(rows, x, y, plot)
    .filter(d => d.value >= 0)
    .map((d, i) => ({...d, color: colorAt(chartColors, i)}));
  const chart = useChart({data, series: [{name: 'value', color: colorAt(chartColors, 0)}]});
  const title = textOf(props.title);
  if (isPending(props.data)) return <Waiting title={title} h="200px" />;
  return (
    <ChartFrame
      title={title}
      description={textOf(props.description)}
      table={{
        columns: [
          {key: 'name', label: cap(x)},
          {key: 'shown', label: cap(y), format: tip},
        ],
        rows: data,
      }}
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
