import {ChakraCheckbox, ChakraCheckboxGroup, ChakraRadioGroup, ChakraSegmentedControl, ChakraSwitch} from './choices';
import {ChakraMultiSelect, ChakraSelect} from './combobox';
import {ChakraButton, ChakraFieldset, ChakraForm, ChakraMenu} from './actions';
import {
  ChakraDateTimeInput,
  ChakraDateTimeInstantInput,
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
  ChakraMultiSelect,
  ChakraFieldset,
  ChakraForm,
  ChakraButton,
  ChakraMenu,
];

/** The inputs of a catalog defined with `dateTime: "instant"`: DateTimeInput reads and writes UTC instants. */
export const INSTANT_INPUTS_UI = INPUTS_UI.map(i => (i === ChakraDateTimeInput ? ChakraDateTimeInstantInput : i));
