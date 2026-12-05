import {createComponentImplementation} from '@a2ui/react';
import {BarList, useChart} from '@chakra-ui/charts';
import {useA2uiTheme} from '@jwcarman/a2ui-chakra';
import {BarListApi} from './catalog/apis';
import {ChartFrame} from './chart-frame';
import {Waiting, cap, colorAt, isPending, rowsOf, slices, textOf, useChartValues} from './common';

/**
 * The bar sits behind its label, so it is a light tint of the chart color: the token at 25% opacity (Chakra's
 * `token/NN` modifier), which works for any color token the app names and reads the same in light and dark mode.
 */
export const barTint = (color: string): string => `${color}/25`;

/** A ranking, largest first. */
export const ChakraBarList = createComponentImplementation(BarListApi, ({props}) => {
  const {chartColors} = useA2uiTheme();
  const {x, y} = props;
  const rows = rowsOf(props.data);
  const {plot, tip} = useChartValues(props.format, rows, [y]);
  const data = slices(rows, x, y, plot);
  const chart = useChart<BarList.Data>({
    data,
    sort: {by: 'value', direction: 'desc'},
    series: [{name: 'name', color: barTint(colorAt(chartColors, 0))}],
  });
  const title = textOf(props.title);
  if (isPending(props.data)) return <Waiting title={title} h="160px" />;
  return (
    <ChartFrame
      title={title}
      description={textOf(props.description)}
      table={{
        columns: [
          {key: 'name', label: cap(x)},
          {key: 'shown', label: cap(y), format: tip},
        ],
        rows: [...data].sort((a, b) => b.value - a.value),
      }}
    >
      <BarList.Root chart={chart}>
        <BarList.Content>
          <BarList.Bar />
          <BarList.Value valueFormatter={tip} />
        </BarList.Content>
      </BarList.Root>
    </ChartFrame>
  );
});
