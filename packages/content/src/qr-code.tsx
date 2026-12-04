import {createComponentImplementation} from '@a2ui/react';
import {QrCode} from '@chakra-ui/react';
import {toText} from '@jwcarman/a2ui-chakra';
import {QrCodeApi} from './catalog/apis';
import {sizeFor} from './shared';

/** A scannable code for a URL or short text. */
export const ChakraQrCode = createComponentImplementation(QrCodeApi, ({props}) => (
  <QrCode.Root value={toText(props.value)} size={sizeFor(props.size)} alignSelf="flex-start">
    <QrCode.Frame>
      <QrCode.Pattern />
    </QrCode.Frame>
  </QrCode.Root>
));
