import {createComponentImplementation} from '@a2ui/react';
import {BarSegment, useChart} from '@chakra-ui/charts';
import {useA2uiTheme} from '@jwcarman/a2ui-chakra';
import {BarSegmentApi} from './catalog/apis';
import {ChartFrame} from './chart-frame';
import {Waiting, cap, colorAt, isPending, rowsOf, slices, textOf, useChartValues} from './common';

/** One bar split into its parts, with a legend showing each value and share. */
export const ChakraBarSegment = createComponentImplementation(BarSegmentApi, ({props}) => {
  const {chartColors} = useA2uiTheme();
  const {x, y} = props;
  const rows = rowsOf(props.data);
  const {plot, tip} = useChartValues(props.format, rows, [y]);
  const data = slices(rows, x, y, plot)
    .filter(d => d.value >= 0)
    .map((d, i) => ({...d, color: colorAt(chartColors, i)}));
  const chart = useChart<BarSegment.Data>({data});
  const title = textOf(props.title);
  if (isPending(props.data)) return <Waiting title={title} h="80px" />;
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
      <BarSegment.Root chart={chart}>
        <BarSegment.Content>
          <BarSegment.Value />
          <BarSegment.Bar tooltip />
          <BarSegment.Label />
        </BarSegment.Content>
        <BarSegment.Legend showValue showPercent valueFormatter={tip} />
      </BarSegment.Root>
    </ChartFrame>
  );
});
