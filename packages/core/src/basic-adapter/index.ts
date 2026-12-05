import type {ReactComponentImplementation} from '@a2ui/react';
import {BasicAudioPlayer, BasicIcon, BasicImage, BasicText, BasicVideo} from './content';
import {BasicButton, BasicCheckBox, BasicChoicePicker, BasicDateTimeInput, BasicSlider, BasicTextField} from './inputs';
import {BasicCard, BasicColumn, BasicDivider, BasicList, BasicModal, BasicRow, BasicTabs} from './layout';

/** The basic catalog's 18 components, each an adapter that renders a Chakra catalog component from the basic props. */
export const BASIC_ADAPTERS: ReactComponentImplementation[] = [
  BasicColumn,
  BasicRow,
  BasicList,
  BasicCard,
  BasicDivider,
  BasicTabs,
  BasicModal,
  BasicText,
  BasicImage,
  BasicIcon,
  BasicVideo,
  BasicAudioPlayer,
  BasicButton,
  BasicTextField,
  BasicCheckBox,
  BasicChoicePicker,
  BasicSlider,
  BasicDateTimeInput,
];
