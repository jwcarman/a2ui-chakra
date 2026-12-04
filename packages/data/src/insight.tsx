import {createComponentImplementation} from '@a2ui/react';
import {Alert} from '@chakra-ui/react';
import {InsightApi} from './catalog/apis';

const STATUS: Record<string, 'info' | 'success' | 'warning' | 'error'> = {info: 'info', good: 'success', warning: 'warning', bad: 'error'};

/** One callout for the most important finding or caution. */
export const ChakraInsight = createComponentImplementation(InsightApi, ({props}) => (
  <Alert.Root role="status" status={STATUS[props.tone ?? 'info']} variant="subtle" rounded="md" alignItems="flex-start">
    <Alert.Indicator />
    <Alert.Content>
      <Alert.Title>{String(props.title ?? '')}</Alert.Title>
      {props.text ? <Alert.Description>{String(props.text)}</Alert.Description> : null}
    </Alert.Content>
  </Alert.Root>
));
