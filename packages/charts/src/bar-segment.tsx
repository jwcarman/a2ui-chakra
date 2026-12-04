import {createComponentImplementation} from '@a2ui/react';
import {BarSegment, useChart} from '@chakra-ui/charts';
import {useA2uiTheme, useFormatter} from '@jwcarman/a2ui-chakra';
import {BarSegmentApi} from './catalog/apis';
import {ChartFrame} from './chart-frame';
import {DEFAULT_FORMAT, Waiting, cap, colorAt, isPending, rowsOf, slices, textOf} from './common';

/** One bar split into its parts, with a legend showing each value and share. */
export const ChakraBarSegment = createComponentImplementation(BarSegmentApi, ({props}) => {
  const {chartColors} = useA2uiTheme();
  const {format} = useFormatter();
  const {x, y} = props;
  const f = props.format ?? DEFAULT_FORMAT;
  const data = slices(rowsOf(props.data), x, y)
    .filter(d => d.value >= 0)
    .map((d, i) => ({...d, color: colorAt(chartColors, i)}));
  const chart = useChart<BarSegment.Data>({data});
  const title = textOf(props.title);
  if (isPending(props.data)) return <Waiting title={title} h="80px" />;
  return (
    <ChartFrame
      title={title}
      description={textOf(props.description)}
      table={{columns: [{key: 'name', label: cap(x)}, {key: 'value', label: cap(y), format: f}], rows: data}}
    >
      <BarSegment.Root chart={chart}>
        <BarSegment.Content>
          <BarSegment.Value />
          <BarSegment.Bar tooltip />
          <BarSegment.Label />
        </BarSegment.Content>
        <BarSegment.Legend showValue showPercent valueFormatter={v => format(v, f)} />
      </BarSegment.Root>
    </ChartFrame>
  );
});
