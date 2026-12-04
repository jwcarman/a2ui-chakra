import {createComponentImplementation} from '@a2ui/react';
import {Alert} from '@chakra-ui/react';
import {toText} from '@jwcarman/a2ui-chakra';
import {AlertApi} from './catalog/apis';

const STATUS: Record<string, 'info' | 'success' | 'warning' | 'error'> = {info: 'info', good: 'success', warning: 'warning', bad: 'error'};

/** A message about the screen or the user's last action, colored by tone. Unknown tones read as info. */
export const ChakraAlert = createComponentImplementation(AlertApi, ({props}) => (
  <Alert.Root role="status" status={STATUS[props.tone ?? 'info'] ?? 'info'} variant="subtle" rounded="md" alignItems="flex-start">
    <Alert.Indicator />
    <Alert.Content>
      <Alert.Title>{toText(props.title)}</Alert.Title>
      {props.text ? <Alert.Description>{toText(props.text)}</Alert.Description> : null}
    </Alert.Content>
  </Alert.Root>
));
