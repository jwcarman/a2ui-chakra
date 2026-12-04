import type {ReactComponentImplementation} from '@a2ui/react';
import {ChakraAudioPlayer, ChakraIcon, ChakraImage, ChakraText, ChakraVideo} from './content';
import {ChakraButton, ChakraCheckBox, ChakraChoicePicker, ChakraDateTimeInput, ChakraSlider, ChakraTextField} from './input';
import {ChakraCard, ChakraColumn, ChakraDivider, ChakraList, ChakraModal, ChakraRow, ChakraTabs} from './layout';

/** The Chakra implementations of the basic catalog's 18 components. Each carries its API's name, which is how the catalog matches it. */
export const BASIC_IMPLEMENTATIONS: ReactComponentImplementation[] = [
  ChakraColumn, ChakraRow, ChakraList, ChakraCard, ChakraDivider, ChakraTabs, ChakraModal, ChakraText, ChakraImage, ChakraIcon, ChakraVideo, ChakraAudioPlayer,
  ChakraButton, ChakraTextField, ChakraCheckBox, ChakraChoicePicker, ChakraSlider, ChakraDateTimeInput,
];
