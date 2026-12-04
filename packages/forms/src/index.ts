import type {CollectionUi} from '@jwcarman/a2ui-chakra';
import {ChakraFieldset} from './fieldset';
import {ChakraNumberInput} from './number-input';
import {ChakraPinInput} from './pin-input';
import {ChakraRatingGroup} from './rating-group';
import {ChakraSegmentedControl} from './segmented-control';
import {ChakraSelect} from './select';
import {ChakraSwitch} from './switch';
import {ChakraTagsInput} from './tags-input';

export {ChakraFieldset} from './fieldset';
export {ChakraNumberInput} from './number-input';
export {ChakraPinInput} from './pin-input';
export {ChakraRatingGroup} from './rating-group';
export {ChakraSegmentedControl} from './segmented-control';
export {ChakraSelect} from './select';
export {ChakraSwitch} from './switch';
export {ChakraTagsInput} from './tags-input';

/** The Chakra implementations of the `forms` collection, matched to it by name. */
export const formsUi: CollectionUi = {
  name: 'forms',
  implementations: [ChakraSwitch, ChakraSelect, ChakraNumberInput, ChakraPinInput, ChakraSegmentedControl, ChakraRatingGroup, ChakraTagsInput, ChakraFieldset],
};
