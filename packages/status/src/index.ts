import type {CollectionUi} from '@jwcarman/a2ui-chakra';
import {ChakraAlert} from './alert';
import {ChakraBadge} from './badge';
import {ChakraEmptyState} from './empty-state';
import {ChakraProgress} from './progress';
import {ChakraSteps} from './steps';
import {ChakraTimeline} from './timeline';

export {ChakraAlert} from './alert';
export {ChakraBadge} from './badge';
export {ChakraEmptyState} from './empty-state';
export {ChakraProgress} from './progress';
export {ChakraSteps} from './steps';
export {ChakraTimeline} from './timeline';

/** The Chakra implementations of the `status` collection, matched to it by name. */
export const statusUi: CollectionUi = {
  name: 'status',
  implementations: [ChakraBadge, ChakraProgress, ChakraSteps, ChakraTimeline, ChakraEmptyState, ChakraAlert],
};
