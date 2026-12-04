import {createComponentImplementation} from '@a2ui/react';
import {Text, Timeline} from '@chakra-ui/react';
import {keyed} from '@jwcarman/a2ui-chakra';
import {TimelineApi} from './catalog/apis';
import {objects, paletteFor, text} from './tone';

/** What happened, in order. Items without a title are skipped. */
export const ChakraTimeline = createComponentImplementation(TimelineApi, ({props}) => {
  const items = objects(props.items).flatMap(i => {
    const title = text(i.title);
    return title ? [{title, time: text(i.time), text: text(i.text), tone: i.tone}] : [];
  });
  return (
    <Timeline.Root>
      {keyed(items).map(({key, item}) => (
        <Timeline.Item key={key}>
          <Timeline.Connector>
            <Timeline.Separator />
            <Timeline.Indicator colorPalette={paletteFor(item.tone)} />
          </Timeline.Connector>
          <Timeline.Content>
            <Timeline.Title>{item.title}</Timeline.Title>
            {item.time ? <Timeline.Description>{item.time}</Timeline.Description> : null}
            {item.text ? <Text fontSize="sm">{item.text}</Text> : null}
          </Timeline.Content>
        </Timeline.Item>
      ))}
    </Timeline.Root>
  );
});
