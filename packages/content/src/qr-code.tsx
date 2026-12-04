import {createComponentImplementation} from '@a2ui/react';
import {Box, QrCode} from '@chakra-ui/react';
import {toText} from '@jwcarman/a2ui-chakra';
import {QrCodeApi} from './catalog/apis';
import {sizeFor} from './shared';

/**
 * A scannable code for a URL or short text. Always dark modules on a light ground with a quiet zone, even in dark
 * mode: many scanners cannot read an inverted code. The `light` class scopes Chakra's light tokens to it.
 */
export const ChakraQrCode = createComponentImplementation(QrCodeApi, ({props}) => (
  <Box className="light" bg="bg" color="fg" p="2" rounded="md" alignSelf="flex-start">
    <QrCode.Root value={toText(props.value)} size={sizeFor(props.size)}>
      <QrCode.Frame>
        <QrCode.Pattern />
      </QrCode.Frame>
    </QrCode.Root>
  </Box>
));
