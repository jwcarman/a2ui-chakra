import {createComponentImplementation} from '@a2ui/react';
import {BarList, useChart} from '@chakra-ui/charts';
import {useA2uiTheme, useFormatter} from '@jwcarman/a2ui-chakra';
import {BarListApi} from './catalog/apis';
import {Waiting, colorAt, isPending, labelled} from './common';
import {PlainTable} from './plain-table';
import {Switchable} from './switchable';

/**
 * The bar sits behind its label, so it is a light tint of the chart color: the token at 25% opacity (Chakra's
 * `token/NN` modifier), which works for any color token the app names and reads the same in light and dark mode.
 */
export const barTint = (color: string): string => `${color}/25`;

/** A ranking, largest first, with a Table view of the same rows. */
export const ChakraBarList = createComponentImplementation(BarListApi, ({props}) => {
  const {chartColors} = useA2uiTheme();
  const {nice} = useFormatter();
  const data = labelled(props.data).map(d => ({name: d.label, value: d.value}));
  const chart = useChart<BarList.Data>({data, sort: {by: 'value', direction: 'desc'}, series: [{name: 'name', color: barTint(colorAt(chartColors, 0))}]});
  const fmt = (n: number) => nice(n, props.unit, props.suffix);
  const title = props.title ? String(props.title) : undefined;
  if (isPending(props.data)) return <Waiting title={title} h="160px" />;
  const bars = (
    <BarList.Root chart={chart}>
      <BarList.Content>
        <BarList.Bar />
        <BarList.Value valueFormatter={fmt} />
      </BarList.Content>
    </BarList.Root>
  );
  const table = <PlainTable cols={[{label: 'Item'}, {label: 'Value', num: true}]} rows={data.map(d => [d.name, fmt(d.value)])} />;
  return (
    <Switchable
      title={title}
      views={[
        {id: 'bars', label: 'Bars', node: bars},
        {id: 'table', label: 'Table', node: table},
      ]}
    />
  );
});
