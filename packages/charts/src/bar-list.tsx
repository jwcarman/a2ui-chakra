import {createComponentImplementation} from '@a2ui/react';
import {BarList, useChart} from '@chakra-ui/charts';
import {useA2uiTheme, useFormatter} from '@jwcarman/a2ui-chakra';
import {BarListApi} from './catalog/apis';
import {ChartFrame} from './chart-frame';
import {DEFAULT_FORMAT, Waiting, cap, colorAt, isPending, rowsOf, slices, textOf} from './common';

/**
 * The bar sits behind its label, so it is a light tint of the chart color: the token at 25% opacity (Chakra's
 * `token/NN` modifier), which works for any color token the app names and reads the same in light and dark mode.
 */
export const barTint = (color: string): string => `${color}/25`;

/** A ranking, largest first. */
export const ChakraBarList = createComponentImplementation(BarListApi, ({props}) => {
  const {chartColors} = useA2uiTheme();
  const {format} = useFormatter();
  const {x, y} = props;
  const f = props.format ?? DEFAULT_FORMAT;
  const data = slices(rowsOf(props.data), x, y);
  const chart = useChart<BarList.Data>({data, sort: {by: 'value', direction: 'desc'}, series: [{name: 'name', color: barTint(colorAt(chartColors, 0))}]});
  const title = textOf(props.title);
  if (isPending(props.data)) return <Waiting title={title} h="160px" />;
  return (
    <ChartFrame
      title={title}
      description={textOf(props.description)}
      table={{columns: [{key: 'name', label: cap(x)}, {key: 'value', label: cap(y), format: f}], rows: [...data].sort((a, b) => b.value - a.value)}}
    >
      <BarList.Root chart={chart}>
        <BarList.Content>
          <BarList.Bar />
          <BarList.Value valueFormatter={v => format(v, f)} />
        </BarList.Content>
      </BarList.Root>
    </ChartFrame>
  );
});
