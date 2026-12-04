import {createComponentImplementation} from '@a2ui/react';
import {Badge} from '@chakra-ui/react';
import {toText} from '@jwcarman/a2ui-chakra';
import {BadgeApi} from './catalog/apis';
import {paletteFor} from './tone';

/** A short state label, colored by tone. */
export const ChakraBadge = createComponentImplementation(BadgeApi, ({props}) => (
  <Badge colorPalette={paletteFor(props.tone)} variant="subtle" alignSelf="flex-start">
    {toText(props.text)}
  </Badge>
));
