import type {CollectionUi} from '@jwcarman/a2ui-chakra';
import {ChakraInsight} from './insight';
import {ChakraStat} from './stat';
import {ChakraDataTable} from './table';

export {ChakraInsight} from './insight';
export {ChakraStat} from './stat';
export {ChakraDataTable} from './table';

/** The Chakra implementations of the `data` collection, matched to it by name. */
export const dataUi: CollectionUi = {name: 'data', implementations: [ChakraStat, ChakraInsight, ChakraDataTable]};
