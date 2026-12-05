import {createComponentImplementation} from '@a2ui/react';
import {ColorSwatch, HStack, Span} from '@chakra-ui/react';
import {BarSegment, useChart} from '@chakra-ui/charts';
import {useA2uiTheme} from '@jwcarman/a2ui-chakra';
import {BarSegmentApi} from './catalog/apis';
import {ChartFrame} from './chart-frame';
import {Waiting, isPending, partsOf, textOf, useSliceChart} from './common';

/** One bar split into its parts, with a legend showing each value and share. */
export const ChakraBarSegment = createComponentImplementation(BarSegmentApi, ({props}) => {
  const {chartColors} = useA2uiTheme();
  const {tip, slices, columns} = useSliceChart(props);
  const data = partsOf(slices, chartColors);
  const chart = useChart<BarSegment.Data>({data});
  // Chakra's value row and hover tooltip show the drawn number with no formatter, so these show each part as the row
  // holds it, in the chart's format, as the legend and the table do.
  const shown = new Map(data.map(d => [d.name, d.shown]));
  const title = textOf(props.title);
  if (isPending(props.data)) return <Waiting title={title} h="80px" />;
  return (
    <ChartFrame
      emptyText={textOf(props.emptyText)}
      title={title}
      description={textOf(props.description)}
      table={{columns, rows: data}}
    >
      <BarSegment.Root chart={chart}>
        <BarSegment.Content>
          <HStack>
            {data.map(d => (
              <HStack
                key={d.name}
                textStyle="sm"
                fontWeight="medium"
                flexShrink="0"
                flex={`${chart.getValuePercent('value', d.value)}%`}
              >
                {tip(d.shown)}
              </HStack>
            ))}
          </HStack>
          <BarSegment.Bar
            tooltip={({payload}) =>
              chart.highlightedSeries === payload.name ? (
                <HStack
                  pos="absolute"
                  top="-4"
                  right="4"
                  bg="bg.panel"
                  textStyle="xs"
                  zIndex="1"
                  px="2.5"
                  py="1"
                  gap="1.5"
                  rounded="l2"
                  shadow="md"
                >
                  <ColorSwatch value={chart.color(payload.color)} boxSize="0.82em" rounded="full" />
                  <Span>{payload.name}</Span>
                  <Span fontFamily="mono" fontWeight="medium">
                    {tip(shown.get(payload.name))}
                  </Span>
                </HStack>
              ) : null
            }
          />
          <BarSegment.Label />
        </BarSegment.Content>
        <BarSegment.Legend showValue showPercent valueFormatter={tip} />
      </BarSegment.Root>
    </ChartFrame>
  );
});
