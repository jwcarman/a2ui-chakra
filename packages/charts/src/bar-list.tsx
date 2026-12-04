import {createComponentImplementation} from '@a2ui/react';
import {BarList, useChart} from '@chakra-ui/charts';
import {useA2uiTheme, useFormatter} from '@jwcarman/a2ui-chakra';
import {BarListApi} from './catalog/apis';
import {Waiting, isPending, labelled} from './common';
import {PlainTable} from './plain-table';
import {Switchable} from './switchable';

/** A ranking, largest first, with a Table view of the same rows. */
export const ChakraBarList = createComponentImplementation(BarListApi, ({props}) => {
  const {accent} = useA2uiTheme();
  const {nice} = useFormatter();
  const data = labelled(props.data).map(d => ({name: d.label, value: d.value}));
  const chart = useChart<BarList.Data>({data, sort: {by: 'value', direction: 'desc'}, series: [{name: 'name', color: `${accent}.subtle`}]});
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
