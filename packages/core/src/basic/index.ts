import type {ReactComponentImplementation} from '@a2ui/react';
import {AudioPlayer, IconC, ImageC, TextC, Video} from './content';
import {ButtonC, CheckBox, ChoicePicker, DateTimeInput, SliderC, TextField} from './input';
import {CardC, Column, Divider, List, Modal, Row, TabsC} from './layout';

/** The Chakra implementations of the basic catalog's 18 components. Each carries its API's name, which is how the catalog matches it. */
export const BASIC_IMPLEMENTATIONS: ReactComponentImplementation[] = [
  Column, Row, List, CardC, Divider, TabsC, Modal, TextC, ImageC, IconC, Video, AudioPlayer, ButtonC, TextField, CheckBox, ChoicePicker, SliderC, DateTimeInput,
];
