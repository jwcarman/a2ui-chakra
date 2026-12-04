import type {CollectionUi} from '@jwcarman/a2ui-chakra';
import {ChakraAccordion} from './accordion';
import {ChakraBreadcrumb} from './breadcrumb';
import {ChakraDrawer} from './drawer';
import {ChakraMenu} from './menu';
import {ChakraPagination} from './pagination';

export {ChakraAccordion} from './accordion';
export {ChakraBreadcrumb} from './breadcrumb';
export {ChakraDrawer} from './drawer';
export {ChakraMenu} from './menu';
export {ChakraPagination} from './pagination';

/** The Chakra implementations of the `navigation` collection, matched to it by name. */
export const navigationUi: CollectionUi = {
  name: 'navigation',
  implementations: [ChakraAccordion, ChakraBreadcrumb, ChakraPagination, ChakraMenu, ChakraDrawer],
};
