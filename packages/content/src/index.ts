import type {CollectionUi} from '@jwcarman/a2ui-chakra';
import {ChakraAvatar} from './avatar';
import {ChakraBlockquote} from './blockquote';
import {ChakraCodeBlock} from './code-block';
import {ChakraDataList} from './data-list';
import {ChakraLink} from './link';
import {ChakraQrCode} from './qr-code';

export {ChakraAvatar} from './avatar';
export {ChakraBlockquote} from './blockquote';
export {ChakraCodeBlock} from './code-block';
export {ChakraDataList} from './data-list';
export {ChakraLink} from './link';
export {ChakraQrCode} from './qr-code';

/** The Chakra implementations of the `content` collection, matched to it by name. */
export const contentUi: CollectionUi = {
  name: 'content',
  implementations: [ChakraAvatar, ChakraBlockquote, ChakraCodeBlock, ChakraLink, ChakraDataList, ChakraQrCode],
};
