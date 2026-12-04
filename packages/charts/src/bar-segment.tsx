import {createComponentImplementation} from '@a2ui/react';
import {BarSegment, useChart} from '@chakra-ui/charts';
import {useA2uiTheme, useFormatter} from '@jwcarman/a2ui-chakra';
import {BarSegmentApi} from './catalog/apis';
import {Titled, Waiting, isPending, labelled} from './common';

/** One bar split into its parts, with a legend showing each value and share. */
export const ChakraBarSegment = createComponentImplementation(BarSegmentApi, ({props}) => {
  const {chartColors} = useA2uiTheme();
  const {nice} = useFormatter();
  const data = labelled(props.data)
    .filter(d => d.value >= 0)
    .map((d, i) => ({name: d.label, value: d.value, color: chartColors[i % chartColors.length] ?? 'blue.solid'}));
  const chart = useChart<BarSegment.Data>({data});
  const fmt = (n: number) => nice(n, props.unit, props.suffix);
  const title = props.title ? String(props.title) : undefined;
  if (isPending(props.data)) return <Waiting title={title} h="80px" />;
  return (
    <Titled title={title}>
      <BarSegment.Root chart={chart}>
        <BarSegment.Content>
          <BarSegment.Value />
          <BarSegment.Bar tooltip />
          <BarSegment.Label />
        </BarSegment.Content>
        <BarSegment.Legend showValue showPercent valueFormatter={fmt} />
      </BarSegment.Root>
    </Titled>
  );
});
