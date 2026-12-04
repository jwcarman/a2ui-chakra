import {createComponentImplementation} from '@a2ui/react';
import {DataList} from '@chakra-ui/react';
import {keyed, toText} from '@jwcarman/a2ui-chakra';
import {DataListApi} from './catalog/apis';
import {factsFrom} from './shared';

/** Labelled facts about one thing. Malformed entries are skipped; values are shown as text. */
export const ChakraDataList = createComponentImplementation(DataListApi, ({props}) => {
  const facts = factsFrom(props.items).map(f => ({label: f.label, value: toText(f.value)}));
  const orientation = props.orientation === 'vertical' ? 'vertical' : 'horizontal';
  return (
    <DataList.Root orientation={orientation}>
      {keyed(facts).map(({key, item}) => (
        <DataList.Item key={key}>
          <DataList.ItemLabel>{item.label}</DataList.ItemLabel>
          <DataList.ItemValue>{item.value}</DataList.ItemValue>
        </DataList.Item>
      ))}
    </DataList.Root>
  );
});
