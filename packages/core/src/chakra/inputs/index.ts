import {
  ChakraCheckbox,
  ChakraCheckboxGroup,
  ChakraRadioGroup,
  ChakraSegmentedControl,
  ChakraSelect,
  ChakraSwitch,
} from './choices';
import {ChakraButton, ChakraFieldset, ChakraForm, ChakraMenu} from './actions';
import {
  ChakraDateTimeInput,
  ChakraNumberInput,
  ChakraPinInput,
  ChakraRating,
  ChakraSlider,
  ChakraTagsInput,
  ChakraTextField,
} from './fields';
import {ChakraMoneyInput} from './money';

/** The React implementation of every inputs component, in the order of the family's APIs. */
export const INPUTS_UI = [
  ChakraTextField,
  ChakraNumberInput,
  ChakraMoneyInput,
  ChakraSlider,
  ChakraDateTimeInput,
  ChakraCheckbox,
  ChakraSwitch,
  ChakraPinInput,
  ChakraRating,
  ChakraTagsInput,
  ChakraRadioGroup,
  ChakraSelect,
  ChakraSegmentedControl,
  ChakraCheckboxGroup,
  ChakraFieldset,
  ChakraForm,
  ChakraButton,
  ChakraMenu,
];
