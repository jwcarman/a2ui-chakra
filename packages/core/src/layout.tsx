import {ChakraGrid} from './chakra/layout';
import {layout} from './catalog/layout';
import type {CollectionUi} from './create-catalog';

// Until the old collections are retired, Grid is also offered as a stand-alone collection UI. It is the layout
// family's Grid.
export {ChakraGrid, gridTemplate} from './chakra/layout';

/** The Chakra implementations of the `layout` collection, matched to it by name. */
export const layoutUi: CollectionUi = {name: layout.name, implementations: [ChakraGrid]};
